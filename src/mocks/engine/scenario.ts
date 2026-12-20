import type {
	ScenarioChangeResponse,
	ScenarioImpactResponse,
	ScenarioReactionResponse,
	ScenarioSnapshotResponse,
} from '@/shared/api/contract'
import { findInstrument } from '../data/instruments'
import { fxOn, hasEnoughHistory, priceOn } from '../data/market'
import type { VersionPosition, VersionRecord } from '../db/types'
import { nowIso, today } from '../lib/dates'
import { kzt, round, sum, usd } from '../lib/money'
import { uuid } from '../lib/random'
import { depositExpectation } from './deposit'
import { hhi, metrics, riskContributions, type Holding } from './metrics'

export interface ScenarioAmount {
	ticker: string
	amount: number
}

export interface ScenarioState {
	positions: ScenarioAmount[]
	cash: number
}

const NEAR_LIMIT_SHARE = 0.8
/** Изменения меньше порога считаются шумом и не порождают реакцию. */
const RETURN_STEP_PP = 0.1
const RISK_STEP_PP = 0.1
const DIVERSIFICATION_STEP = 0.3

/** Текущий состав версии в тенге по сегодняшним ценам. */
export function stateOf(version: VersionRecord): ScenarioState {
	const date = today()
	const fx = fxOn(date)
	return {
		positions: version.positions.map((position) => ({
			ticker: position.ticker,
			amount: position.quantity * priceOn(position.ticker, date) * fx,
		})),
		cash: Number(version.cash_kzt),
	}
}

const totalOf = (state: ScenarioState) =>
	sum(state.positions.map((item) => item.amount)) + state.cash

function holdingsOf(state: ScenarioState) {
	const total = totalOf(state)
	return state.positions
		.filter((item) => item.amount > 0)
		.flatMap((item) => {
			const instrument = findInstrument(item.ticker)
			return instrument && hasEnoughHistory(instrument) && total > 0
				? [{ instrument, weight: item.amount / total } satisfies Holding]
				: []
		})
}

function limitStatus(
	cvar: number | null,
	maxLoss: number | null,
): ScenarioSnapshotResponse['limit_status'] {
	if (cvar === null || maxLoss === null) return 'UNKNOWN'
	if (cvar > maxLoss) return 'ABOVE'
	if (cvar > maxLoss * NEAR_LIMIT_SHARE) return 'NEAR'
	return 'WITHIN'
}

export function snapshot(
	state: ScenarioState,
	horizonMonths: number,
	maxLossPct: number | null,
): ScenarioSnapshotResponse {
	const total = totalOf(state)
	const live = state.positions.filter((item) => item.amount > 0)
	const holdings = holdingsOf(state)
	const model = holdings.length ? metrics(holdings, horizonMonths) : null
	const weights = live.map((item) => (total ? item.amount / total : 0))
	const top = live.reduce<ScenarioAmount | undefined>(
		(best, item) => (!best || item.amount > best.amount ? item : best),
		undefined,
	)
	const concentration = hhi(weights)
	return {
		value_kzt: kzt(total),
		cash_kzt: kzt(state.cash),
		positions_count: live.length,
		metrics: model,
		top_ticker: top?.ticker ?? null,
		top_weight_pct: top && total ? round((top.amount / total) * 100, 2) : 0,
		effective_positions: concentration ? round(1 / concentration, 1) : 0,
		limit_status: limitStatus(model?.cvar_95_pct ?? null, maxLossPct),
		deposit: model?.expected_return_pct
			? depositExpectation(model.expected_return_pct, horizonMonths)
			: null,
	}
}

function changeKind(
	before: number,
	after: number,
): ScenarioChangeResponse['kind'] {
	const EPS = 1
	if (before <= EPS && after > EPS) return 'ADDED'
	if (before > EPS && after <= EPS) return 'REMOVED'
	if (after - before > EPS) return 'INCREASED'
	if (before - after > EPS) return 'DECREASED'
	return 'UNCHANGED'
}

function changes(before: ScenarioState, after: ScenarioState) {
	const tickers = [
		...new Set([
			...before.positions.map((item) => item.ticker),
			...after.positions.map((item) => item.ticker),
		]),
	]
	const beforeTotal = totalOf(before)
	const afterTotal = totalOf(after)
	const contributionMap = (state: ScenarioState) => {
		const holdings = holdingsOf(state)
		const values = riskContributions(holdings)
		return new Map(
			holdings.map((holding, index) => [
				holding.instrument.ticker,
				values[index] ?? 0,
			]),
		)
	}
	const riskBefore = contributionMap(before)
	const riskAfter = contributionMap(after)
	return tickers.map((ticker): ScenarioChangeResponse => {
		const was =
			before.positions.find((item) => item.ticker === ticker)?.amount ?? 0
		const now =
			after.positions.find((item) => item.ticker === ticker)?.amount ?? 0
		return {
			ticker,
			name: findInstrument(ticker)?.name ?? ticker,
			kind: changeKind(was, now),
			before_kzt: kzt(was),
			after_kzt: kzt(now),
			before_weight: beforeTotal ? round(was / beforeTotal, 4) : 0,
			after_weight: afterTotal ? round(now / afterTotal, 4) : 0,
			risk_contribution_before_pct: riskBefore.get(ticker) ?? null,
			risk_contribution_after_pct: riskAfter.get(ticker) ?? null,
		}
	})
}

/** Величина изменения без знака: направление уже названо словами «выше» или «ниже». */
const pp = (value: number) =>
	`${Math.abs(value).toLocaleString('ru-RU', { maximumFractionDigits: 1 })} п. п.`
const num = (value: number) =>
	value.toLocaleString('ru-RU', { maximumFractionDigits: 1 })
const pct = (value: number) =>
	`${value.toLocaleString('ru-RU', { maximumFractionDigits: 1 })} %`

function reactions(
	before: ScenarioSnapshotResponse,
	after: ScenarioSnapshotResponse,
	input: { maxLossPct: number | null; missing: string[]; added: number },
) {
	const list: ScenarioReactionResponse[] = []
	if (input.missing.length)
		list.push({
			kind: 'INSUFFICIENT_DATA',
			tone: 'CRITICAL',
			title: 'Недостаточно данных для достоверной оценки',
			text: `Для ${input.missing.join(', ')} нет годовой истории цен. Эти позиции не учтены в оценке риска и доходности, поэтому итог ниже неполный.`,
		})
	if (input.added >= 1)
		list.push({
			kind: 'CAPITAL_ADDED',
			tone: 'NEUTRAL',
			title: 'Добавлен капитал',
			text: `Сценарий увеличивает вложения на ${Math.round(input.added).toLocaleString('ru-RU')} ₸. Довнесение не считается доходом при сравнении с депозитом.`,
		})
	const returnBefore = before.metrics?.expected_return_pct?.mid
	const returnAfter = after.metrics?.expected_return_pct?.mid
	const riskBefore = before.metrics?.cvar_95_pct
	const riskAfter = after.metrics?.cvar_95_pct
	if (returnBefore !== undefined && returnAfter !== undefined) {
		const delta = returnAfter - returnBefore
		if (delta >= RETURN_STEP_PP)
			list.push({
				kind: 'RETURN_UP',
				tone: 'POSITIVE',
				title: `Ожидаемая доходность выше на ${pp(delta)}`,
				text: `Оценка за горизонт: ${pct(returnBefore)} → ${pct(returnAfter)}. Сопутствующий риск: ${riskBefore !== undefined && riskAfter !== undefined ? `${pct(riskBefore)} → ${pct(riskAfter)}` : 'не оценён'}.`,
			})
		else if (delta <= -RETURN_STEP_PP)
			list.push({
				kind: 'RETURN_DOWN',
				tone: 'NEGATIVE',
				title: `Ожидаемая доходность ниже на ${pp(delta)}`,
				text: `Оценка за горизонт: ${pct(returnBefore)} → ${pct(returnAfter)}.`,
			})
	}
	if (riskBefore !== undefined && riskAfter !== undefined) {
		const delta = riskAfter - riskBefore
		if (delta >= RISK_STEP_PP)
			list.push({
				kind: 'RISK_UP',
				tone: 'NEGATIVE',
				title: `Оценочный риск выше на ${pp(delta)}`,
				text: `Средняя потеря в худших 5 % исходов: ${pct(riskBefore)} → ${pct(riskAfter)}.`,
			})
		else if (delta <= -RISK_STEP_PP)
			list.push({
				kind: 'RISK_DOWN',
				tone: 'POSITIVE',
				title: `Оценочный риск ниже на ${pp(delta)}`,
				text: `Средняя потеря в худших 5 % исходов: ${pct(riskBefore)} → ${pct(riskAfter)}.`,
			})
	}
	if (after.limit_status === 'ABOVE' && riskAfter !== undefined)
		list.push({
			kind: 'RISK_LIMIT_EXCEEDED',
			tone: 'CRITICAL',
			title: 'Превышена допустимая потеря',
			text: `Оценочная потеря ${pct(riskAfter)} выше вашего лимита ${pct(input.maxLossPct ?? 0)}. Такой состав не будет отмечен как рекомендованный.`,
		})
	const diversification = after.effective_positions - before.effective_positions
	if (diversification <= -DIVERSIFICATION_STEP)
		list.push({
			kind: 'DIVERSIFICATION_DOWN',
			tone: 'NEGATIVE',
			title: 'Диверсификация ухудшилась',
			text: `Эффективное число позиций ${num(before.effective_positions)} → ${num(after.effective_positions)}. Крупнейшая позиция ${after.top_ticker ?? '—'} займёт ${pct(after.top_weight_pct)} вместо ${pct(before.top_weight_pct)} у прежнего лидера: капитал распределён менее равномерно.`,
		})
	else if (diversification >= DIVERSIFICATION_STEP)
		list.push({
			kind: 'DIVERSIFICATION_UP',
			tone: 'POSITIVE',
			title: 'Диверсификация улучшилась',
			text: `Эффективное число позиций ${num(before.effective_positions)} → ${num(after.effective_positions)}. Результат меньше зависит от одного актива.`,
		})
	const verdictBefore = before.deposit?.verdict
	const verdictAfter = after.deposit?.verdict
	if (verdictBefore && verdictAfter && verdictBefore !== verdictAfter) {
		if (verdictAfter === 'NO_ADVANTAGE')
			list.push({
				kind: 'DEPOSIT_ADVANTAGE_LOST',
				tone: 'NEGATIVE',
				title: 'Пропадает ожидаемое преимущество над депозитом',
				text: `Средняя оценка ${pct(after.deposit?.portfolio_return_pct.mid ?? 0)} не выше дохода депозита ${pct(after.deposit?.deposit_return_pct ?? 0)} за тот же срок.`,
			})
		else if (verdictBefore === 'NO_ADVANTAGE')
			list.push({
				kind: 'DEPOSIT_ADVANTAGE_GAINED',
				tone: 'POSITIVE',
				title: 'Появляется ожидаемое преимущество над депозитом',
				text: `Средняя оценка ${pct(after.deposit?.portfolio_return_pct.mid ?? 0)} против ${pct(after.deposit?.deposit_return_pct ?? 0)} на депозите. Это оценка, а не гарантия.`,
			})
	}
	return list
}

function verdict(
	list: ScenarioReactionResponse[],
	missing: string[],
): ScenarioImpactResponse['verdict'] {
	if (missing.length) return 'INSUFFICIENT_DATA'
	if (list.some((item) => item.kind === 'RISK_LIMIT_EXCEEDED')) return 'WORSENS'
	const good = list.filter((item) => item.tone === 'POSITIVE').length
	const bad = list.filter((item) => item.tone === 'NEGATIVE').length
	if (!good && !bad) return 'NEUTRAL'
	if (good && !bad) return 'IMPROVES'
	if (bad && !good) return 'WORSENS'
	return 'MIXED'
}

export function evaluate(input: {
	version: VersionRecord
	after: ScenarioState
	horizonMonths: number
	maxLossPct: number | null
}): ScenarioImpactResponse {
	const before = stateOf(input.version)
	const beforeSnapshot = snapshot(before, input.horizonMonths, input.maxLossPct)
	const afterSnapshot = snapshot(
		input.after,
		input.horizonMonths,
		input.maxLossPct,
	)
	const added = Math.max(totalOf(input.after) - totalOf(before), 0)
	const missing = input.after.positions
		.filter((item) => item.amount > 0)
		.filter((item) => {
			const instrument = findInstrument(item.ticker)
			return !instrument || !hasEnoughHistory(instrument)
		})
		.map((item) => item.ticker)
	const list = reactions(beforeSnapshot, afterSnapshot, {
		maxLossPct: input.maxLossPct,
		missing,
		added,
	})
	return {
		base_version_id: input.version.id,
		horizon_months: input.horizonMonths,
		max_loss_pct: input.maxLossPct,
		additional_capital_kzt: kzt(added),
		before: beforeSnapshot,
		after: afterSnapshot,
		changes: changes(before, input.after),
		reactions: list,
		verdict: verdict(list, missing),
		within_limits: afterSnapshot.limit_status !== 'ABOVE',
		missing_tickers: missing,
		as_of: today(),
		is_test: true,
	}
}

/**
 * Новая версия из сценария. Цена входа сохраняется для неизменных и уменьшенных позиций,
 * для увеличенных — средневзвешенная, чтобы не терять накопленный результат.
 */
export function versionFromScenario(input: {
	base: VersionRecord
	after: ScenarioState
	impact: ScenarioImpactResponse
	reason: string | null
}): VersionRecord {
	const date = today()
	const fx = fxOn(date)
	const previous = new Map(
		input.base.positions.map((item) => [item.ticker, item]),
	)
	const total = totalOf(input.after)
	const positions: VersionPosition[] = input.after.positions
		.filter((item) => item.amount > 0)
		.map((item) => {
			const price = priceOn(item.ticker, date)
			const quantity = price ? item.amount / fx / price : 0
			const old = previous.get(item.ticker)
			const entry =
				!old || old.quantity <= 0
					? price
					: quantity > old.quantity
						? (old.quantity * old.entry_price_usd +
								(quantity - old.quantity) * price) /
							quantity
						: old.entry_price_usd
			return {
				ticker: item.ticker,
				weight: total ? round(item.amount / total, 4) : 0,
				quantity,
				entry_price_usd: entry,
			}
		})
	return {
		id: uuid(),
		portfolio_id: input.base.portfolio_id,
		version: input.base.version + 1,
		source: 'MANUAL',
		capital_kzt: kzt(total),
		priced_on: date,
		usd_kzt: usd(fx),
		analysis_run_id: null,
		optimization_run_id: null,
		is_test: true,
		created_at: nowIso(),
		cash_kzt: kzt(input.after.cash),
		contribution_kzt: input.impact.additional_capital_kzt,
		reason: input.reason,
		within_limits: input.impact.within_limits,
		positions,
		metrics: input.impact.after.metrics,
	}
}
