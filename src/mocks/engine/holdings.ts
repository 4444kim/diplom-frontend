import type {
	HoldingRowResponse,
	HoldingsAssessmentResponse,
	ScenarioReactionResponse,
} from '@/shared/api/contract'
import { findInstrument } from '../data/instruments'
import { fxOn, hasEnoughHistory, priceOn } from '../data/market'
import type { VersionRecord } from '../db/types'
import { nowIso, today } from '../lib/dates'
import { kzt, round, sum, usd } from '../lib/money'
import { uuid } from '../lib/random'
import { snapshot } from './scenario'

export interface HoldingInput {
	ticker: string
	quantity: number
	avgPrice: number
	currency: 'USD' | 'KZT'
	purchasedOn: string | null
}

/** Порог концентрации, после которого позиция считается доминирующей. */
const CONCENTRATION_PCT = 35
const MIN_EFFECTIVE_POSITIONS = 3
/** Средняя цена дальше этого множителя от рыночной на дату — вероятна ошибка ввода. */
const PRICE_SANITY = 3

const issueText: Record<NonNullable<HoldingRowResponse['issue']>, string> = {
	UNKNOWN_TICKER: 'Такого тикера нет в каталоге. Проверьте написание.',
	NO_PRICE_HISTORY:
		'Истории цен меньше года: стоимость посчитана, но риск и прогноз по этой позиции не оцениваются.',
	INVALID_QUANTITY: 'Количество должно быть больше нуля.',
	INVALID_PRICE: 'Средняя цена должна быть больше нуля.',
	FUTURE_DATE: 'Дата покупки не может быть в будущем.',
	DUPLICATE_TICKER: 'Тикер уже есть выше. Объедините позиции в одну строку.',
	PRICE_FAR_FROM_MARKET:
		'Цена сильно отличается от рыночной на эту дату. Проверьте валюту и цену за одну бумагу.',
}
const BLOCKING = new Set<HoldingRowResponse['issue']>([
	'UNKNOWN_TICKER',
	'INVALID_QUANTITY',
	'INVALID_PRICE',
	'FUTURE_DATE',
	'DUPLICATE_TICKER',
])

function rowIssue(
	row: HoldingInput,
	index: number,
	rows: HoldingInput[],
	date: string,
): HoldingRowResponse['issue'] {
	const instrument = findInstrument(row.ticker)
	if (!instrument) return 'UNKNOWN_TICKER'
	if (!(row.quantity > 0)) return 'INVALID_QUANTITY'
	if (!(row.avgPrice > 0)) return 'INVALID_PRICE'
	if (row.purchasedOn && row.purchasedOn > date) return 'FUTURE_DATE'
	if (rows.slice(0, index).some((other) => other.ticker === row.ticker))
		return 'DUPLICATE_TICKER'
	const on = row.purchasedOn ?? date
	const market = priceOn(row.ticker, on)
	const avgUsd = row.currency === 'USD' ? row.avgPrice : row.avgPrice / fxOn(on)
	if (
		market > 0 &&
		(avgUsd > market * PRICE_SANITY || avgUsd < market / PRICE_SANITY)
	)
		return 'PRICE_FAR_FROM_MARKET'
	if (!hasEnoughHistory(instrument)) return 'NO_PRICE_HISTORY'
	return null
}

const costOf = (row: HoldingInput, date: string) =>
	row.currency === 'KZT'
		? row.quantity * row.avgPrice
		: row.quantity * row.avgPrice * fxOn(row.purchasedOn ?? date)

const pct = (value: number) =>
	`${value.toLocaleString('ru-RU', { maximumFractionDigits: 1 })} %`

export function assessHoldings(input: {
	rows: HoldingInput[]
	cash: number
	horizonMonths: number
	maxLossPct: number | null
}): HoldingsAssessmentResponse {
	const date = today()
	const fx = fxOn(date)
	const checked = input.rows.map((row, index) => {
		const issue = rowIssue(row, index, input.rows, date)
		const blocking = BLOCKING.has(issue)
		const value = blocking
			? null
			: row.quantity * priceOn(row.ticker, date) * fx
		const cost = blocking ? null : costOf(row, date)
		return { row, issue, blocking, value, cost }
	})
	const valid = checked.filter((item) => !item.blocking)
	const positionsValue = sum(valid.map((item) => item.value ?? 0))
	const total = positionsValue + input.cash
	const cost = sum(valid.map((item) => item.cost ?? 0)) + input.cash
	const pnl = valid.length ? total - cost : null

	const rows: HoldingRowResponse[] = checked.map((item, index) => ({
		index,
		ticker: item.row.ticker,
		name: findInstrument(item.row.ticker)?.name ?? null,
		issue: item.issue,
		issue_text: item.issue ? issueText[item.issue] : null,
		blocking: item.blocking,
		cost_kzt: item.cost === null ? null : kzt(item.cost),
		value_kzt: item.value === null ? null : kzt(item.value),
		pnl_kzt:
			item.value === null || item.cost === null
				? null
				: kzt(item.value - item.cost),
		pnl_pct:
			item.value === null || !item.cost
				? null
				: round((item.value / item.cost - 1) * 100, 2),
		weight: item.value === null || !total ? 0 : round(item.value / total, 4),
		last_price_usd: findInstrument(item.row.ticker)
			? usd(priceOn(item.row.ticker, date))
			: null,
	}))

	const state = {
		positions: valid.map((item) => ({
			ticker: item.row.ticker,
			amount: item.value ?? 0,
		})),
		cash: input.cash,
	}
	const shot = snapshot(state, input.horizonMonths, input.maxLossPct)
	const findings: ScenarioReactionResponse[] = []
	const noHistory = checked.filter((item) => item.issue === 'NO_PRICE_HISTORY')
	if (noHistory.length)
		findings.push({
			kind: 'INSUFFICIENT_DATA',
			tone: 'CRITICAL',
			title: 'Оценка риска неполная',
			text: `Для ${noHistory.map((item) => item.row.ticker).join(', ')} меньше года истории цен. Эти позиции учтены в стоимости, но не в риске и прогнозе.`,
		})
	const cvar = shot.metrics?.cvar_95_pct
	if (shot.limit_status === 'ABOVE' && cvar !== undefined)
		findings.push({
			kind: 'RISK_LIMIT_EXCEEDED',
			tone: 'CRITICAL',
			title: 'Риск выше вашей допустимой потери',
			text: `Оценочная потеря в худших 5 % исходов ${pct(cvar)}, ваш лимит ${pct(input.maxLossPct ?? 0)}. Портфель не соответствует риск-профилю.`,
		})
	else if (shot.limit_status === 'NEAR' && cvar !== undefined)
		findings.push({
			kind: 'RISK_UP',
			tone: 'NEGATIVE',
			title: 'Риск близко к допустимой потере',
			text: `Оценочная потеря ${pct(cvar)} при лимите ${pct(input.maxLossPct ?? 0)}. Запас небольшой.`,
		})
	else if (shot.limit_status === 'WITHIN' && cvar !== undefined)
		findings.push({
			kind: 'RISK_DOWN',
			tone: 'POSITIVE',
			title: 'Риск в пределах профиля',
			text: `Оценочная потеря ${pct(cvar)} не выше вашего лимита ${pct(input.maxLossPct ?? 0)}.`,
		})
	if (shot.top_weight_pct > CONCENTRATION_PCT)
		findings.push({
			kind: 'DIVERSIFICATION_DOWN',
			tone: 'NEGATIVE',
			title: `Высокая концентрация в ${shot.top_ticker}`,
			text: `${shot.top_ticker} занимает ${pct(shot.top_weight_pct)} стоимости. Результат портфеля сильно зависит от одного актива.`,
		})
	else if (
		shot.positions_count > 1 &&
		shot.effective_positions < MIN_EFFECTIVE_POSITIONS
	)
		findings.push({
			kind: 'DIVERSIFICATION_DOWN',
			tone: 'NEGATIVE',
			title: 'Слабая диверсификация',
			text: `Эффективно в портфеле ${shot.effective_positions.toLocaleString('ru-RU')} позиции: капитал распределён неравномерно.`,
		})
	else if (shot.positions_count >= MIN_EFFECTIVE_POSITIONS)
		findings.push({
			kind: 'DIVERSIFICATION_UP',
			tone: 'POSITIVE',
			title: 'Капитал распределён равномерно',
			text: `Крупнейшая позиция ${shot.top_ticker} — ${pct(shot.top_weight_pct)}.`,
		})
	if (shot.deposit?.verdict === 'NO_ADVANTAGE')
		findings.push({
			kind: 'DEPOSIT_ADVANTAGE_LOST',
			tone: 'NEGATIVE',
			title: 'Нет ожидаемого преимущества над депозитом',
			text: `Средняя оценка ${pct(shot.deposit.portfolio_return_pct.mid)} за ${shot.deposit.horizon_months} мес. против ${pct(shot.deposit.deposit_return_pct)} на депозите.`,
		})
	else if (shot.deposit?.verdict === 'ADVANTAGE')
		findings.push({
			kind: 'DEPOSIT_ADVANTAGE_GAINED',
			tone: 'POSITIVE',
			title: 'Ожидается преимущество над депозитом',
			text: `Даже нижняя граница оценки ${pct(shot.deposit.portfolio_return_pct.low)} выше депозита ${pct(shot.deposit.deposit_return_pct)}. Это оценка, а не гарантия.`,
		})
	if (total > 0 && input.cash / total > 0.2)
		findings.push({
			kind: 'CAPITAL_ADDED',
			tone: 'NEUTRAL',
			title: 'Много свободных средств',
			text: `${pct((input.cash / total) * 100)} стоимости не вложено. Их можно распределить в редакторе состава после сохранения.`,
		})

	return {
		rows,
		cost_kzt: kzt(cost),
		value_kzt: kzt(total),
		cash_kzt: kzt(input.cash),
		pnl_kzt: pnl === null ? null : kzt(pnl),
		pnl_pct: pnl === null || !cost ? null : round((pnl / cost) * 100, 2),
		snapshot: shot,
		horizon_months: input.horizonMonths,
		max_loss_pct: input.maxLossPct,
		findings,
		can_save: valid.length > 0 && checked.every((item) => !item.blocking),
		as_of: date,
		is_test: true,
	}
}

/** Первая версия из существующих активов: количество и цена входа — как ввёл пользователь. */
export function versionFromHoldings(input: {
	portfolioId: string
	rows: HoldingInput[]
	cash: number
	assessment: HoldingsAssessmentResponse
}): VersionRecord {
	const date = today()
	const total = Number(input.assessment.value_kzt)
	return {
		id: uuid(),
		portfolio_id: input.portfolioId,
		version: 1,
		source: 'HOLDINGS',
		capital_kzt: input.assessment.cost_kzt,
		priced_on: date,
		usd_kzt: usd(fxOn(date)),
		analysis_run_id: null,
		optimization_run_id: null,
		is_test: true,
		created_at: nowIso(),
		cash_kzt: kzt(input.cash),
		contribution_kzt: kzt(0),
		reason: null,
		within_limits: input.assessment.snapshot.limit_status !== 'ABOVE',
		positions: input.rows.map((row) => {
			const on = row.purchasedOn ?? date
			const value = row.quantity * priceOn(row.ticker, date) * fxOn(date)
			return {
				ticker: row.ticker,
				weight: total ? round(value / total, 4) : 0,
				quantity: row.quantity,
				entry_price_usd:
					row.currency === 'USD' ? row.avgPrice : row.avgPrice / fxOn(on),
			}
		}),
		metrics: input.assessment.snapshot.metrics,
	}
}
