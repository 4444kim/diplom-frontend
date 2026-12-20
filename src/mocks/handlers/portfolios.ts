import { z } from 'zod'
import { db } from '../db/store'
import { findInstrument } from '../data/instruments'
import { depositComparison, depositExpectation } from '../engine/deposit'
import { evaluate, versionFromScenario } from '../engine/scenario'
import { buildPortfolio, pushAlert } from '../engine/factory'
import {
	attribution,
	currentVersion,
	detail,
	observation,
	risk,
	summary,
	valuationSeries,
	valueOn,
	versionDetail,
	versionsOf,
	versionSummary,
} from '../engine/portfolio'
import { runStatus } from '../engine/runs'
import { nowIso, today } from '../lib/dates'
import { fail, notFound, ok } from '../lib/http'
import { idempotent } from '../lib/idempotency'
import { round } from '../lib/money'
import { currentProfile, ownedPortfolio, ownedRun } from '../lib/owned'
import { route, type Context } from '../lib/router'
import { parseBody } from '../lib/validate'

const savePortfolio = z.object({
	analysis_run_id: z.uuid('Неизвестный анализ'),
	name: z.string().trim().min(1, 'Введите название').max(80).optional(),
})
const renamePortfolio = z.object({
	name: z
		.string()
		.trim()
		.min(1, 'Введите название')
		.max(80, 'Название — до 80 символов'),
})
const startObservation = z.object({
	horizon_months: z.number().int().min(1).max(120).optional(),
})
const valuationPeriods = ['1M', '3M', '6M', '1Y', 'ALL'] as const
const attributionPeriods = ['1D', '1W', '1M', '3M', 'ALL'] as const

function period<T extends readonly string[]>(
	value: string | null,
	allowed: T,
	fallback: T[number],
): T[number] {
	if (value === null) return fallback
	return allowed.includes(value)
		? value
		: fail(422, 'VALIDATION_FAILED', 'Неизвестный период', 'period')
}

const scenarioRequest = z.object({
	base_version_id: z.string().min(1),
	positions: z
		.array(
			z.object({
				ticker: z.string().trim().min(1).max(12),
				amount_kzt: z.coerce
					.number()
					.min(0, 'Сумма не может быть отрицательной'),
			}),
		)
		.max(40, 'Не больше 40 позиций'),
	cash_kzt: z.coerce
		.number()
		.min(0, 'Свободные средства не могут быть отрицательными'),
})

const saveScenarioRequest = scenarioRequest.extend({
	reason: z.string().trim().max(200).nullable().optional(),
	accept_limit_breach: z.boolean().optional(),
})

/** Проверка сценария: актуальная версия, известные тикеры, без вывода денег. */
function scenarioOf(context: Context, input: z.infer<typeof scenarioRequest>) {
	const portfolio = activePortfolio(context)
	const version = currentVersion(portfolio.id, db.versions)
	if (!version) return notFound('VERSION_NOT_FOUND', 'Нет версии портфеля')
	if (version.id !== input.base_version_id)
		fail(
			409,
			'VERSION_CONFLICT',
			'Портфель изменился, пока вы редактировали сценарий. Обновите страницу и проверьте изменения заново',
		)
	const merged = new Map<string, number>()
	for (const item of input.positions) {
		const ticker = item.ticker.toUpperCase()
		if (!findInstrument(ticker))
			fail(
				422,
				'INSTRUMENT_NOT_FOUND',
				`Инструмент ${ticker} не найден`,
				'positions',
			)
		merged.set(ticker, (merged.get(ticker) ?? 0) + item.amount_kzt)
	}
	const after = {
		positions: [...merged].map(([ticker, amount]) => ({ ticker, amount })),
		cash: input.cash_kzt,
	}
	const current = valueOn(version, today())
	const next =
		after.cash + after.positions.reduce((total, item) => total + item.amount, 0)
	if (next < current - 1)
		fail(
			422,
			'WITHDRAWAL_NOT_SUPPORTED',
			'Сумма сценария меньше текущей стоимости. Вывод средств не поддерживается: оставьте высвобожденные деньги свободными',
			'cash_kzt',
		)
	const profile = currentProfile(context)
	return {
		portfolio,
		version,
		after,
		horizon:
			portfolio.observation.horizon_months ?? profile?.horizon_months ?? 12,
		maxLoss: profile?.max_loss_pct ?? null,
	}
}

function activePortfolio(context: Context) {
	const portfolio = ownedPortfolio(context)
	if (portfolio.status === 'ARCHIVED')
		fail(409, 'PORTFOLIO_ARCHIVED', 'Портфель в архиве')
	return portfolio
}

export const portfolioRoutes = [
	route('POST', '/portfolios', (context) => {
		const input = parseBody(savePortfolio, context.body)
		const run = ownedRun(context, input.analysis_run_id)
		if (runStatus(run) !== 'READY')
			fail(409, 'RUN_NOT_READY', 'Сохранить можно только готовый анализ')
		const response = idempotent(context, 'portfolios', () => {
			const existing = db.portfolios.find(
				(item) => item.origin_analysis_run_id === run.id,
			)
			if (existing) return detail(existing, db.versions)
			const count = db.portfolios.filter(
				(item) => item.user_id === context.user.id,
			).length
			const { portfolio } = buildPortfolio(db, {
				run,
				name: input.name ?? `Портфель ${count + 1}`,
				createdAt: nowIso(),
				pricedOn: today(),
			})
			pushAlert(db, {
				userId: context.user.id,
				category: 'PORTFOLIO',
				kind: 'portfolio.created',
				title: `Создан виртуальный портфель «${portfolio.name}»`,
				target: { type: 'portfolio', id: portfolio.id },
				createdAt: nowIso(),
			})
			return detail(portfolio, db.versions)
		})
		return ok(response, 201)
	}),
	route('GET', '/portfolios', ({ user, query }) => {
		const status = query.get('status') ?? 'ACTIVE'
		return ok(
			db.portfolios
				.filter(
					(item) =>
						item.user_id === user.id &&
						(status === 'ALL' || item.status === status),
				)
				.sort((left, right) => right.created_at.localeCompare(left.created_at))
				.map((item) => summary(item, db.versions)),
		)
	}),
	route('GET', '/portfolios/:portfolioId', (context) =>
		ok(detail(ownedPortfolio(context), db.versions)),
	),
	route('PATCH', '/portfolios/:portfolioId', (context) => {
		const input = parseBody(renamePortfolio, context.body)
		const portfolio = activePortfolio(context)
		portfolio.name = input.name
		return ok(detail(portfolio, db.versions))
	}),
	route('POST', '/portfolios/:portfolioId/archive', (context) => {
		const portfolio = activePortfolio(context)
		portfolio.status = 'ARCHIVED'
		portfolio.archived_at = nowIso()
		return ok(detail(portfolio, db.versions))
	}),
	route('GET', '/portfolios/:portfolioId/valuations', (context) =>
		ok(
			valuationSeries(
				ownedPortfolio(context),
				db.versions,
				period(context.query.get('period'), valuationPeriods, '3M'),
			),
		),
	),
	route('GET', '/portfolios/:portfolioId/deposit-comparison', (context) => {
		const portfolio = ownedPortfolio(context)
		const selected = period(
			context.query.get('period'),
			valuationPeriods,
			'ALL',
		)
		const points = valuationSeries(portfolio, db.versions, selected).points
		const horizon = portfolio.observation.horizon_months ?? 12
		const model = risk(
			portfolio,
			db.versions,
			currentProfile(context)?.max_loss_pct ?? null,
		).model
		return ok(
			depositComparison({
				portfolioId: portfolio.id,
				period: selected,
				points,
				flows: versionsOf(portfolio.id, db.versions)
					.slice(1)
					.filter((version) => Number(version.contribution_kzt) > 0)
					.map((version) => ({
						date: version.priced_on,
						amount: Number(version.contribution_kzt),
					})),
				expectation: model?.expected_return_pct
					? depositExpectation(model.expected_return_pct, horizon)
					: null,
			}),
		)
	}),
	route('GET', '/portfolios/:portfolioId/attribution', (context) =>
		ok(
			attribution(
				ownedPortfolio(context),
				db.versions,
				period(context.query.get('period'), attributionPeriods, '1M'),
			),
		),
	),
	route('GET', '/portfolios/:portfolioId/risk', (context) =>
		ok(
			risk(
				ownedPortfolio(context),
				db.versions,
				currentProfile(context)?.max_loss_pct ?? null,
			),
		),
	),
	route('POST', '/portfolios/:portfolioId/scenarios/evaluate', (context) => {
		const input = parseBody(scenarioRequest, context.body)
		const scenario = scenarioOf(context, input)
		return ok(
			evaluate({
				version: scenario.version,
				after: scenario.after,
				horizonMonths: scenario.horizon,
				maxLossPct: scenario.maxLoss,
			}),
		)
	}),
	route('POST', '/portfolios/:portfolioId/versions', (context) => {
		const input = parseBody(saveScenarioRequest, context.body)
		const response = idempotent(context, 'scenario', () => {
			const scenario = scenarioOf(context, input)
			const impact = evaluate({
				version: scenario.version,
				after: scenario.after,
				horizonMonths: scenario.horizon,
				maxLossPct: scenario.maxLoss,
			})
			if (
				!impact.changes.some((item) => item.kind !== 'UNCHANGED') &&
				Number(impact.additional_capital_kzt) === 0 &&
				Number(impact.after.cash_kzt) === Number(impact.before.cash_kzt)
			)
				fail(
					422,
					'SCENARIO_UNCHANGED',
					'Сценарий не отличается от текущего состава',
				)
			if (!impact.within_limits && !input.accept_limit_breach)
				fail(
					422,
					'RISK_LIMIT_NOT_ACCEPTED',
					'Сценарий превышает допустимую потерю. Подтвердите, что сохраняете его как собственный сценарий',
					'accept_limit_breach',
				)
			const version = versionFromScenario({
				base: scenario.version,
				after: scenario.after,
				impact,
				reason: input.reason ?? null,
			})
			db.versions.push(version)
			pushAlert(db, {
				userId: context.user.id,
				category: 'PORTFOLIO',
				kind: 'portfolio.version',
				title: `«${scenario.portfolio.name}»: сохранена версия ${version.version}${impact.within_limits ? '' : ' вне допустимой потери'}`,
				target: { type: 'portfolio', id: scenario.portfolio.id },
				createdAt: nowIso(),
			})
			return versionDetail(version)
		})
		return ok(response, 201)
	}),
	route('GET', '/portfolios/:portfolioId/versions', (context) =>
		ok(
			versionsOf(ownedPortfolio(context).id, db.versions)
				.reverse()
				.map(versionSummary),
		),
	),
	route('GET', '/portfolio-versions/:versionId', ({ params, user }) => {
		const version = db.versions.find((item) => item.id === params.versionId)
		const owner = db.portfolios.find(
			(item) => item.id === version?.portfolio_id,
		)
		if (!version || owner?.user_id !== user.id)
			return notFound('VERSION_NOT_FOUND', 'Версия не найдена')
		return ok(versionDetail(version))
	}),
	route('GET', '/portfolios/:portfolioId/observation', (context) =>
		ok(observation(ownedPortfolio(context), db.versions)),
	),
	route('POST', '/portfolios/:portfolioId/observation/start', (context) => {
		const input = parseBody(startObservation, context.body)
		const portfolio = activePortfolio(context)
		const response = idempotent(
			context,
			`observation-start:${portfolio.id}`,
			() => {
				if (portfolio.observation.status === 'ACTIVE')
					fail(409, 'OBSERVATION_EXISTS', 'Наблюдение уже идёт')
				const version = currentVersion(portfolio.id, db.versions)
				portfolio.observation = {
					status: 'ACTIVE',
					started_on: today(),
					horizon_months:
						input.horizon_months ??
						currentProfile(context)?.horizon_months ??
						12,
					completed_on: null,
					start_value_kzt: version ? round(valueOn(version, today()), 2) : null,
					end_value_kzt: null,
				}
				return observation(portfolio, db.versions)
			},
		)
		return ok(response, 201)
	}),
	route('POST', '/portfolios/:portfolioId/observation/complete', (context) => {
		const portfolio = ownedPortfolio(context)
		const response = idempotent(
			context,
			`observation-complete:${portfolio.id}`,
			() => {
				if (portfolio.observation.status !== 'ACTIVE')
					fail(409, 'OBSERVATION_NOT_ACTIVE', 'Наблюдение не запущено')
				const version = currentVersion(portfolio.id, db.versions)
				portfolio.observation = {
					...portfolio.observation,
					status: 'COMPLETED',
					completed_on: today(),
					end_value_kzt: version ? round(valueOn(version, today()), 2) : null,
				}
				return observation(portfolio, db.versions)
			},
		)
		return ok(response)
	}),
]
