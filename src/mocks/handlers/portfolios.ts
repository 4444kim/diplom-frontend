import { z } from 'zod'
import { db } from '../db/store'
import { depositComparison, depositExpectation } from '../engine/deposit'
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
		const selected = period(context.query.get('period'), valuationPeriods, 'ALL')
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
