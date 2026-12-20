import { z } from 'zod'
import { db } from '../db/store'
import { pushAlert } from '../engine/factory'
import { optimise } from '../engine/optimization'
import {
	createVersion,
	currentVersion,
	positions,
	valueOn,
	versionSummary,
} from '../engine/portfolio'
import { optimizationView } from '../engine/runs'
import { nowIso, today } from '../lib/dates'
import { fail, notFound, ok } from '../lib/http'
import { idempotent } from '../lib/idempotency'
import { kzt } from '../lib/money'
import { uuid } from '../lib/random'
import { currentProfile, ownedPortfolio } from '../lib/owned'
import { route, type Context } from '../lib/router'
import { parseBody } from '../lib/validate'

const OPTIMIZATION_DURATION_MS = 3500
const objectiveLabels = {
	MIN_RISK: 'Меньше риска',
	BALANCED: 'Сбалансированная',
	MAX_RETURN: 'Больше доходности',
}

const createOptimization = z.object({
	objective: z.enum(['MIN_RISK', 'BALANCED', 'MAX_RETURN']),
	max_weight_pct: z
		.number()
		.min(10, 'Доля одной позиции — от 10%')
		.max(100, 'Доля одной позиции — до 100%')
		.optional(),
})

function ownedOptimization(context: Context) {
	return (
		db.optimizations.find(
			(item) =>
				item.id === context.params.runId && item.user_id === context.user.id,
		) ?? notFound('OPTIMIZATION_NOT_FOUND', 'Оптимизация не найдена')
	)
}

const view = (record: (typeof db.optimizations)[number]) =>
	optimizationView(record, currentVersion(record.portfolio_id, db.versions)?.id)

export const optimizationRoutes = [
	route('POST', '/portfolios/:portfolioId/optimizations', (context) => {
		const input = parseBody(createOptimization, context.body)
		const portfolio = ownedPortfolio(context)
		if (portfolio.status === 'ARCHIVED')
			fail(409, 'PORTFOLIO_ARCHIVED', 'Портфель в архиве')
		const response = idempotent(
			context,
			`optimizations:${portfolio.id}`,
			() => {
				const version =
					currentVersion(portfolio.id, db.versions) ??
					notFound('VERSION_NOT_FOUND')
				const profile = currentProfile(context)
				const baseValue = valueOn(version, today())
				const maxWeight = input.max_weight_pct ?? 35
				const outcome = optimise({
					objective: input.objective,
					maxWeightPct: maxWeight,
					maxLossPct: profile?.max_loss_pct ?? 15,
					horizonMonths: profile?.horizon_months ?? 12,
					baseValueKzt: baseValue,
					current: positions(version).map((position) => ({
						ticker: position.ticker,
						name: position.name,
						weight: position.current_weight,
					})),
				})
				const createdAt = nowIso()
				const finishesAt = new Date(
					Date.now() + OPTIMIZATION_DURATION_MS,
				).toISOString()
				const record = {
					id: uuid(),
					user_id: context.user.id,
					portfolio_id: portfolio.id,
					base_version_id: version.id,
					objective: input.objective,
					final_status: outcome.status,
					finishes_at: finishesAt,
					reason_code: outcome.reasonCode,
					as_of: today(),
					max_loss_pct: profile?.max_loss_pct ?? 15,
					max_weight_pct: maxWeight,
					base_value_kzt: kzt(baseValue),
					changes: outcome.changes,
					metrics_before: outcome.metricsBefore,
					metrics_after: outcome.metricsAfter,
					turnover_pct: outcome.turnoverPct,
					turnover_kzt: outcome.turnoverKzt,
					model_version: 'dss-opt-0.3.0',
					is_test: true,
					saved_version_id: null,
					created_at: createdAt,
					finished_at: finishesAt,
				}
				db.optimizations.push(record)
				pushAlert(db, {
					userId: context.user.id,
					category: 'PORTFOLIO',
					kind: 'optimization.ready',
					title: `Оптимизация «${objectiveLabels[input.objective]}» готова`,
					target: { type: 'optimization', id: record.id },
					createdAt: finishesAt,
				})
				return view(record)
			},
		)
		return ok(response, 202)
	}),
	route('GET', '/optimizations/:runId', (context) =>
		ok(view(ownedOptimization(context))),
	),
	route('POST', '/optimizations/:runId/save', (context) => {
		const record = ownedOptimization(context)
		const current = view(record)
		if (current.status !== 'READY')
			fail(409, 'RUN_NOT_READY', 'Оптимизация ещё не готова')
		const response = idempotent(
			context,
			`optimization-save:${record.id}`,
			() => {
				if (!current.is_current)
					fail(
						409,
						'VERSION_CONFLICT',
						'Портфель изменился после расчёта. Запустите оптимизацию снова.',
					)
				const base =
					currentVersion(record.portfolio_id, db.versions) ??
					notFound('VERSION_NOT_FOUND')
				const profile = currentProfile(context)
				const version = createVersion({
					portfolioId: record.portfolio_id,
					version: base.version + 1,
					source: 'OPTIMIZATION',
					capitalKzt: valueOn(base, today()),
					pricedOn: today(),
					weights: record.changes.map((change) => ({
						ticker: change.ticker,
						weight: change.proposed_weight,
					})),
					horizonMonths: profile?.horizon_months ?? 12,
					optimizationRunId: record.id,
				})
				version.capital_kzt = base.capital_kzt
				db.versions.push(version)
				record.saved_version_id = version.id
				return versionSummary(version)
			},
		)
		return ok(response, 201)
	}),
]
