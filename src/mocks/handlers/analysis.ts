import { z } from 'zod'
import { changePct, priceOn } from '../data/market'
import { db } from '../db/store'
import { buildRun, pushAlert } from '../engine/factory'
import { runStatus, runSummary, runView } from '../engine/runs'
import { addMonths, nowIso, today } from '../lib/dates'
import { fail, ok, paginate } from '../lib/http'
import { idempotent } from '../lib/idempotency'
import { currentProfile, ownedPortfolio, ownedRun } from '../lib/owned'
import { route } from '../lib/router'
import { round, sum } from '../lib/money'
import { parseBody } from '../lib/validate'
import { currentVersion } from '../engine/portfolio'
import type { RunRecord } from '../db/types'

const createRun = z.object({
	include_tickers: z
		.array(z.string().trim().min(1))
		.max(10, 'Не больше 10 тикеров')
		.optional(),
	source_portfolio_id: z.uuid().optional(),
})

const finalStatuses = new Set([
	'READY',
	'INFEASIBLE',
	'INSUFFICIENT_DATA',
	'FAILED',
])
const alertTitles: Record<string, string> = {
	READY: 'Анализ готов: найден подходящий портфель',
	INFEASIBLE: 'Подходящий портфель не найден',
	INSUFFICIENT_DATA: 'Недостаточно данных для анализа',
}

export function settleRuns(userId: string) {
	for (const run of db.runs) {
		if (run.user_id !== userId || run.cancelled) continue
		const status = runStatus(run)
		const notified = db.alerts.some((alert) => alert.target?.id === run.id)
		if (finalStatuses.has(status) && !notified)
			pushAlert(db, {
				userId,
				category: 'ANALYSIS',
				kind: `analysis.${status.toLowerCase()}`,
				title: alertTitles[status] ?? 'Анализ завершён',
				target: { type: 'analysis', id: run.id },
				reasonCode: run.reason_code,
				createdAt: run.finishes_at,
			})
	}
}

function outcome(run: RunRecord) {
	const horizonEnd = addMonths(run.as_of, run.params.horizon_months)
	const date = today()
	const evaluated = horizonEnd <= date
	const allocation = run.result?.allocation ?? []
	const end = evaluated ? horizonEnd : date
	const positions = allocation.map((item) => {
		const start = priceOn(item.ticker, run.as_of)
		const last = priceOn(item.ticker, end)
		return {
			ticker: item.ticker,
			weight: item.weight,
			start_price_usd: start.toFixed(4),
			end_price_usd: evaluated ? last.toFixed(4) : null,
			return_pct: changePct(start, last),
		}
	})
	const observed = round(
		sum(positions.map((position) => position.weight * position.return_pct)),
		2,
	)
	const predicted = run.result?.metrics?.expected_return_pct ?? null
	const elapsed = Date.parse(date) - Date.parse(run.as_of)
	const total = Date.parse(horizonEnd) - Date.parse(run.as_of)
	return {
		status: allocation.length
			? evaluated
				? 'EVALUATED'
				: 'PENDING_OUTCOME'
			: 'OUTCOME_UNAVAILABLE',
		as_of: run.as_of,
		horizon_end: horizonEnd,
		evaluated_on: evaluated ? horizonEnd : null,
		progress_pct: Math.min(100, round((elapsed / total) * 100, 1)),
		predicted_return_pct: predicted,
		observed_return_pct: evaluated ? observed : null,
		within_range:
			evaluated && predicted
				? observed >= predicted.low && observed <= predicted.high
				: null,
		positions,
		is_test: true,
	} as const
}

export const analysisRoutes = [
	route('POST', '/analysis-runs', (context) => {
		const input = parseBody(createRun, context.body)
		const profile =
			currentProfile(context) ??
			fail(409, 'PROFILE_REQUIRED', 'Сначала заполните инвестиционный профиль')
		const view = idempotent(context, 'analysis-runs', () => {
			const portfolio = input.source_portfolio_id
				? ownedPortfolio(context, input.source_portfolio_id)
				: null
			const sourceTickers = portfolio
				? (currentVersion(portfolio.id, db.versions)?.positions.map(
						(position) => position.ticker,
					) ?? [])
				: []
			const run = buildRun({
				profile,
				asOf: today(),
				createdAt: nowIso(),
				includeTickers: [
					...new Set([
						...(input.include_tickers ?? []).map((ticker) =>
							ticker.toUpperCase(),
						),
						...sourceTickers,
					]),
				],
				sourcePortfolioId: portfolio?.id ?? null,
			})
			db.runs.push(run)
			return runView(run, db.portfolios)
		})
		return ok(view, 202)
	}),
	route('GET', '/analysis-runs', (context) => {
		settleRuns(context.user.id)
		const status = context.query.get('status')
		const items = db.runs
			.filter((run) => run.user_id === context.user.id)
			.map((run) => runSummary(run, db.portfolios))
			.filter((run) => !status || run.status === status)
			.sort((left, right) => right.created_at.localeCompare(left.created_at))
		return paginate(items, context.query)
	}),
	route('GET', '/analysis-runs/:runId', (context) => {
		settleRuns(context.user.id)
		return ok(runView(ownedRun(context), db.portfolios))
	}),
	route('POST', '/analysis-runs/:runId/cancel', (context) => {
		const run = ownedRun(context)
		const status = runStatus(run)
		if (status !== 'QUEUED' && status !== 'RUNNING')
			fail(409, 'RUN_NOT_CANCELLABLE', 'Расчёт уже завершён')
		run.cancelled = true
		run.finished_at = nowIso()
		return ok(runView(run, db.portfolios))
	}),
	route('GET', '/analysis-runs/:runId/outcome', (context) => {
		const run = ownedRun(context)
		if (runStatus(run) !== 'READY')
			fail(
				409,
				'OUTCOME_NOT_APPLICABLE',
				'Исход доступен только для готового анализа',
			)
		return ok(outcome(run))
	}),
]
