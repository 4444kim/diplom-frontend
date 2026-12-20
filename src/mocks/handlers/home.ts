import { findInstrument } from '../data/instruments'
import { fxOn, priceOn } from '../data/market'
import { db } from '../db/store'
import type {
	HomeTotalsResponse,
	HomeWarningResponse,
} from '@/shared/api/contract'
import type { PortfolioRecord } from '../db/types'
import { depositExpectation } from '../engine/deposit'
import {
	currentVersion,
	risk,
	summary,
	valuation,
	valueOn,
} from '../engine/portfolio'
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

function totals(active: PortfolioRecord[]): HomeTotalsResponse {
	const valuations = active.map((item) => valuation(item, db.versions))
	const value = sum(valuations.map((item) => Number(item.value_kzt)))
	const invested = sum(valuations.map((item) => Number(item.invested_kzt)))
	const dayKnown = valuations.filter((item) => item.day_change_kzt !== null)
	const dayChange = sum(dayKnown.map((item) => Number(item.day_change_kzt)))
	const previous = value - dayChange
	return {
		portfolios_count: active.length,
		value_kzt: kzt(value),
		invested_kzt: kzt(invested),
		pnl_kzt: kzt(value - invested),
		pnl_pct: invested ? round(((value - invested) / invested) * 100, 2) : null,
		day_change_kzt: dayKnown.length ? kzt(dayChange) : null,
		day_change_pct:
			dayKnown.length && previous
				? round((dayChange / previous) * 100, 2)
				: null,
		as_of: valuations[0]?.as_of ?? null,
	}
}

const CONCENTRATION_LIMIT_PCT = 35
const FORECAST_DROP_PP = 1

/** Аналитические предупреждения: каждое ведёт на экран, где видна причина. */
function warnings(
	active: PortfolioRecord[],
	maxLossPct: number | null,
): HomeWarningResponse[] {
	const list: HomeWarningResponse[] = []
	const target = (
		portfolioId: string,
		tab: HomeWarningResponse['target']['tab'],
	) => ({
		kind: 'PORTFOLIO' as const,
		portfolio_id: portfolioId,
		tab,
		run_id: null,
	})
	for (const portfolio of active) {
		const portfolioRisk = risk(portfolio, db.versions, maxLossPct)
		const name = portfolio.name
		if (
			portfolioRisk.limit_status === 'ABOVE' ||
			portfolioRisk.limit_status === 'NEAR'
		)
			list.push({
				id: `risk:${portfolio.id}`,
				kind: 'RISK_LIMIT',
				severity:
					portfolioRisk.limit_status === 'ABOVE' ? 'CRITICAL' : 'WARNING',
				title:
					portfolioRisk.limit_status === 'ABOVE'
						? 'Просадка превысила допустимую потерю'
						: 'Просадка близка к допустимой потере',
				text: `Наибольшая просадка за год ${formatPct(portfolioRisk.historical.max_drawdown_1y_pct)} при лимите ${formatPct(maxLossPct)}.`,
				portfolio_name: name,
				target: target(portfolio.id, 'risk'),
			})
		if (portfolioRisk.concentration.top_weight_pct > CONCENTRATION_LIMIT_PCT)
			list.push({
				id: `concentration:${portfolio.id}`,
				kind: 'CONCENTRATION',
				severity: 'WARNING',
				title: 'Высокая концентрация',
				text: `${portfolioRisk.concentration.top_ticker} занимает ${formatPct(portfolioRisk.concentration.top_weight_pct)} портфеля. Результат сильно зависит от одного актива.`,
				portfolio_name: name,
				target: target(portfolio.id, 'diversification'),
			})
		const version = currentVersion(portfolio.id, db.versions)
		const before = version?.metrics?.expected_return_pct?.mid
		const now = portfolioRisk.model?.expected_return_pct?.mid
		if (
			before !== undefined &&
			now !== undefined &&
			before - now > FORECAST_DROP_PP
		)
			list.push({
				id: `forecast:${portfolio.id}`,
				kind: 'FORECAST_DOWN',
				severity: 'WARNING',
				title: 'Оценка доходности снизилась',
				text: `При сохранении версии модель ожидала ${formatPct(before)}, сейчас ${formatPct(now)} за горизонт.`,
				portfolio_name: name,
				target: target(portfolio.id, 'result'),
			})
		const interval = portfolioRisk.model?.expected_return_pct
		if (interval) {
			const horizon = portfolio.observation.horizon_months ?? 12
			const expectation = depositExpectation(interval, horizon)
			if (expectation.verdict === 'NO_ADVANTAGE')
				list.push({
					id: `deposit:${portfolio.id}`,
					kind: 'NO_DEPOSIT_ADVANTAGE',
					severity: 'INFO',
					title: 'Нет ожидаемого преимущества над депозитом',
					text: `Средняя оценка ${formatPct(interval.mid)} за ${horizon} мес. против ${formatPct(expectation.deposit_return_pct)} на депозите при меньшем риске.`,
					portfolio_name: name,
					target: target(portfolio.id, 'result'),
				})
		}
	}
	const data = freshness()
	if (data.status !== 'OK')
		list.push({
			id: 'data',
			kind: 'STALE_DATA',
			severity: 'WARNING',
			title: 'Рыночные данные устарели',
			text: 'Оценки и стоимость рассчитаны по последним доступным ценам и могут отличаться от текущих.',
			portfolio_name: null,
			target: { kind: 'DATA', portfolio_id: null, tab: null, run_id: null },
		})
	const order = { CRITICAL: 0, WARNING: 1, INFO: 2 }
	return list.sort(
		(left, right) => order[left.severity] - order[right.severity],
	)
}

const formatPct = (value: number | null | undefined) =>
	value === null || value === undefined
		? '—'
		: `${value.toLocaleString('ru-RU', { maximumFractionDigits: 1 })} %`

export const homeRoutes = [
	route('GET', '/home', (context) => {
		settleRuns(context.user.id)
		const portfolio = primaryPortfolio(context)
		const latest = db.runs
			.filter((run) => run.user_id === context.user.id)
			.sort((left, right) => right.created_at.localeCompare(left.created_at))[0]
		const active = db.portfolios.filter(
			(item) => item.user_id === context.user.id && item.status === 'ACTIVE',
		)
		const profile = currentProfile(context)
		return ok({
			totals: totals(active),
			warnings: warnings(active, profile?.max_loss_pct ?? null),
			profile_max_loss_pct: profile?.max_loss_pct ?? null,
			has_profile: Boolean(profile),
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
