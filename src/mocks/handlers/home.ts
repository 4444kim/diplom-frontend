import { findInstrument } from '../data/instruments'
import { fxOn, priceOn } from '../data/market'
import { db } from '../db/store'
import { currentVersion, risk, summary, valueOn } from '../engine/portfolio'
import { runSummary } from '../engine/runs'
import { businessDaysAgo, today } from '../lib/dates'
import { ok } from '../lib/http'
import { kzt, round, sum } from '../lib/money'
import { currentProfile } from '../lib/owned'
import { route, type Context } from '../lib/router'
import { settleRuns } from './analysis'
import { freshness } from './system'

function primaryPortfolio(context: Context) {
	return db.portfolios
		.filter(
			(item) => item.user_id === context.user.id && item.status === 'ACTIVE',
		)
		.sort((left, right) => right.created_at.localeCompare(left.created_at))[0]
}

export const homeRoutes = [
	route('GET', '/home', (context) => {
		settleRuns(context.user.id)
		const portfolio = primaryPortfolio(context)
		const latest = db.runs
			.filter((run) => run.user_id === context.user.id)
			.sort((left, right) => right.created_at.localeCompare(left.created_at))[0]
		return ok({
			has_profile: Boolean(currentProfile(context)),
			portfolio: portfolio ? summary(portfolio, db.versions) : null,
			portfolios_count: db.portfolios.filter(
				(item) => item.user_id === context.user.id && item.status === 'ACTIVE',
			).length,
			latest_run: latest ? runSummary(latest, db.portfolios) : null,
			unread_alerts: db.alerts.filter(
				(alert) => alert.user_id === context.user.id && !alert.read_at,
			).length,
			data: freshness(),
		})
	}),
	route('GET', '/daily-brief', (context) => {
		const portfolio = primaryPortfolio(context)
		const empty = {
			brief_key: null,
			portfolio_id: null,
			portfolio_name: null,
			from: null,
			to: null,
			value_kzt: null,
			change_kzt: null,
			change_pct: null,
			price_effect_kzt: null,
			fx_effect_kzt: null,
			movers: [],
			risk: null,
			data: freshness(),
		}
		if (!portfolio)
			return ok({ available: false, reason: 'NO_PORTFOLIO', ...empty })
		const version = currentVersion(portfolio.id, db.versions)
		const to = today()
		const from = businessDaysAgo(1, to)
		if (!version || version.priced_on > from)
			return ok({ available: false, reason: 'NOT_ENOUGH_DATA', ...empty })
		const start = valueOn(version, from)
		const end = valueOn(version, to)
		const movers = version.positions
			.map((position) => {
				const before =
					position.quantity * priceOn(position.ticker, from) * fxOn(from)
				const after =
					position.quantity * priceOn(position.ticker, to) * fxOn(to)
				return {
					ticker: position.ticker,
					name: findInstrument(position.ticker)?.name ?? position.ticker,
					change_kzt: kzt(after - before),
					change_pct: before ? round(((after - before) / before) * 100, 2) : 0,
				}
			})
			.sort(
				(left, right) => Math.abs(right.change_pct) - Math.abs(left.change_pct),
			)
			.slice(0, 3)
		const priceEffect = sum(
			version.positions.map(
				(position) =>
					position.quantity *
					(priceOn(position.ticker, to) - priceOn(position.ticker, from)) *
					fxOn(from),
			),
		)
		const portfolioRisk = risk(
			portfolio,
			db.versions,
			currentProfile(context)?.max_loss_pct ?? null,
		)
		return ok({
			available: true,
			reason: null,
			brief_key: `${portfolio.id}:${to}`,
			portfolio_id: portfolio.id,
			portfolio_name: portfolio.name,
			from,
			to,
			value_kzt: kzt(end),
			change_kzt: kzt(end - start),
			change_pct: start ? round(((end - start) / start) * 100, 2) : 0,
			price_effect_kzt: kzt(priceEffect),
			fx_effect_kzt: kzt(end - start - priceEffect),
			movers,
			risk: {
				limit_status: portfolioRisk.limit_status,
				max_drawdown_1y_pct: portfolioRisk.historical.max_drawdown_1y_pct,
				max_loss_pct: portfolioRisk.max_loss_pct,
			},
			data: freshness(),
		})
	}),
]
