import type {
	AttributionResponse,
	ObservationResponse,
	PortfolioResponse,
	PortfolioSummaryResponse,
	PositionResponse,
	RiskResponse,
	SeriesPointResponse,
	ValuationResponse,
	ValuationSeriesResponse,
	VersionResponse,
	VersionSummaryResponse,
} from '@/shared/api/contract'
import { findInstrument } from '../data/instruments'
import {
	annualVolatility,
	changePct,
	fxOn,
	fxSeries,
	lastYear,
	maxDrawdown,
	priceOn,
} from '../data/market'
import {
	addMonths,
	businessDaysAgo,
	daysBetween,
	nowIso,
	today,
} from '../lib/dates'
import { kzt, quantity, round, sum, usd } from '../lib/money'
import { omit } from '../lib/object'
import { uuid } from '../lib/random'
import type {
	PortfolioRecord,
	VersionPosition,
	VersionRecord,
} from '../db/types'
import { holdingsFromWeights } from './analysis'
import { hhi, metrics, riskContributions } from './metrics'

type ValuationPeriod = ValuationSeriesResponse['period']
type AttributionPeriod = AttributionResponse['period']

const valuationDays: Record<ValuationPeriod, number | null> = {
	'1M': 21,
	'3M': 63,
	'6M': 126,
	'1Y': 252,
	ALL: null,
}

const attributionDays: Record<AttributionPeriod, number | null> = {
	'1D': 1,
	'1W': 5,
	'1M': 21,
	'3M': 63,
	ALL: null,
}

const NEAR_LIMIT_SHARE = 0.8

export function currentVersion(portfolioId: string, versions: VersionRecord[]) {
	return versions
		.filter((version) => version.portfolio_id === portfolioId)
		.sort((left, right) => right.version - left.version)[0]
}

export function versionsOf(portfolioId: string, versions: VersionRecord[]) {
	return versions
		.filter((version) => version.portfolio_id === portfolioId)
		.sort((left, right) => left.version - right.version)
}

const positionValue = (position: VersionPosition, date: string) =>
	position.quantity * priceOn(position.ticker, date) * fxOn(date)

/** Стоимость версии на дату: позиции по ценам закрытия плюс свободные средства. */
export const valueOn = (version: VersionRecord, date: string) =>
	sum(version.positions.map((position) => positionValue(position, date))) +
	Number(version.cash_kzt)

/** Вложено: стартовый капитал первой версии и все довнесения в следующих. */
export function investedOf(portfolioId: string, versions: VersionRecord[]) {
	const list = versionsOf(portfolioId, versions)
	return (
		Number(list[0]?.capital_kzt ?? 0) +
		sum(list.slice(1).map((version) => Number(version.contribution_kzt)))
	)
}

export function valuation(
	portfolio: PortfolioRecord,
	versions: VersionRecord[],
): ValuationResponse {
	const version = currentVersion(portfolio.id, versions)
	const date = today()
	const invested = investedOf(portfolio.id, versions)
	if (!version)
		return {
			as_of: null,
			usd_kzt: null,
			value_kzt: kzt(0),
			invested_kzt: kzt(invested),
			pnl_kzt: kzt(0),
			pnl_pct: 0,
			day_change_kzt: null,
			day_change_pct: null,
			is_test: true,
		}
	const value = valueOn(version, date)
	const previousDate = businessDaysAgo(1, date)
	const previous =
		previousDate >= version.priced_on ? valueOn(version, previousDate) : null
	return {
		as_of: date,
		usd_kzt: usd(fxOn(date)),
		value_kzt: kzt(value),
		invested_kzt: kzt(invested),
		pnl_kzt: kzt(value - invested),
		pnl_pct: changePct(invested, value),
		day_change_kzt: previous === null ? null : kzt(value - previous),
		day_change_pct: previous === null ? null : changePct(previous, value),
		is_test: true,
	}
}

export function positions(version: VersionRecord): PositionResponse[] {
	const date = today()
	const values = version.positions.map((position) =>
		positionValue(position, date),
	)
	const total = sum(values) + Number(version.cash_kzt)
	return version.positions.map((position, index) => {
		const instrument = findInstrument(position.ticker)
		const price = priceOn(position.ticker, date)
		const previous = priceOn(position.ticker, businessDaysAgo(1, date))
		const entryValue =
			position.quantity * position.entry_price_usd * fxOn(version.priced_on)
		const value = values[index] ?? 0
		return {
			ticker: position.ticker,
			name: instrument?.name ?? position.ticker,
			type: instrument?.type ?? 'STOCK',
			sector: instrument?.sector ?? null,
			quantity: quantity(position.quantity),
			entry_price_usd: usd(position.entry_price_usd),
			last_price_usd: usd(price),
			value_kzt: kzt(value),
			target_weight: position.weight,
			current_weight: total ? round(value / total, 4) : 0,
			pnl_kzt: kzt(value - entryValue),
			pnl_pct: changePct(entryValue, value),
			day_change_pct: changePct(previous, price),
		}
	})
}

/** Довнесённый после даты капитал: не доход, поэтому вычитается из результата наблюдения. */
function contributedSince(
	portfolioId: string,
	versions: VersionRecord[],
	from: string | null,
) {
	if (!from) return 0
	return sum(
		versionsOf(portfolioId, versions)
			.filter((version) => version.priced_on >= from && version.version > 1)
			.map((version) => Number(version.contribution_kzt)),
	)
}

export function observation(
	portfolio: PortfolioRecord,
	versions: VersionRecord[],
): ObservationResponse {
	const record = portfolio.observation
	const version = currentVersion(portfolio.id, versions)
	const current =
		record.status === 'COMPLETED'
			? record.end_value_kzt
			: version
				? valueOn(version, today())
				: null
	const horizonEnd =
		record.started_on && record.horizon_months
			? addMonths(record.started_on, record.horizon_months)
			: null
	const progress =
		record.started_on && horizonEnd
			? Math.min(
					100,
					round(
						(daysBetween(record.started_on, today()) /
							Math.max(daysBetween(record.started_on, horizonEnd), 1)) *
							100,
						1,
					),
				)
			: null
	return {
		status: record.status,
		started_on: record.started_on,
		horizon_end: horizonEnd,
		horizon_months: record.horizon_months,
		start_value_kzt:
			record.start_value_kzt === null ? null : kzt(record.start_value_kzt),
		value_kzt: current === null ? null : kzt(current),
		return_pct:
			record.start_value_kzt !== null && current !== null
				? changePct(
						record.start_value_kzt,
						current -
							contributedSince(portfolio.id, versions, record.started_on),
					)
				: null,
		progress_pct: record.status === 'COMPLETED' ? 100 : progress,
		completed_on: record.completed_on,
		is_test: true,
	}
}

export function summary(
	portfolio: PortfolioRecord,
	versions: VersionRecord[],
): PortfolioSummaryResponse {
	const version = currentVersion(portfolio.id, versions)
	return {
		id: portfolio.id,
		name: portfolio.name,
		status: portfolio.status,
		version: version?.version ?? 1,
		positions_count: version?.positions.length ?? 0,
		valuation: valuation(portfolio, versions),
		observation: {
			status: portfolio.observation.status,
			started_on: portfolio.observation.started_on,
		},
		is_test: true,
		created_at: portfolio.created_at,
	}
}

export function detail(
	portfolio: PortfolioRecord,
	versions: VersionRecord[],
): PortfolioResponse {
	const version = currentVersion(portfolio.id, versions)
	if (!version) throw new Error('Portfolio has no versions')
	return {
		...summary(portfolio, versions),
		version_id: version.id,
		version_source: version.source,
		priced_on: version.priced_on,
		positions: positions(version),
		cash_kzt: version.cash_kzt,
		metrics: version.metrics,
		origin_analysis_run_id: portfolio.origin_analysis_run_id,
		archived_at: portfolio.archived_at,
	}
}

export function versionSummary(version: VersionRecord): VersionSummaryResponse {
	return {
		...omit(version, ['positions', 'metrics']),
		positions_count: version.positions.length,
	}
}

export function versionDetail(version: VersionRecord): VersionResponse {
	return {
		...versionSummary(version),
		positions: version.positions.map((position) => ({
			ticker: position.ticker,
			name: findInstrument(position.ticker)?.name ?? position.ticker,
			weight: position.weight,
			quantity: quantity(position.quantity),
			entry_price_usd: usd(position.entry_price_usd),
			value_kzt: kzt(
				position.quantity * position.entry_price_usd * Number(version.usd_kzt),
			),
		})),
		metrics: version.metrics,
	}
}

function seriesDates(portfolioId: string, versions: VersionRecord[]) {
	const first = versionsOf(portfolioId, versions)[0]
	return first
		? fxSeries()
				.map((point) => point.date)
				.filter((date) => date >= first.priced_on)
		: []
}

function versionOn(
	portfolioId: string,
	versions: VersionRecord[],
	date: string,
) {
	return versionsOf(portfolioId, versions)
		.filter((version) => version.priced_on <= date)
		.at(-1)
}

export function valueSeries(
	portfolioId: string,
	versions: VersionRecord[],
): SeriesPointResponse[] {
	return seriesDates(portfolioId, versions).flatMap((date) => {
		const version = versionOn(portfolioId, versions, date)
		return version ? [{ date, value: round(valueOn(version, date), 2) }] : []
	})
}

export function valuationSeries(
	portfolio: PortfolioRecord,
	versions: VersionRecord[],
	period: ValuationPeriod,
): ValuationSeriesResponse {
	const points = valueSeries(portfolio.id, versions)
	const days = valuationDays[period]
	return {
		period,
		points: days === null ? points : points.slice(-days - 1),
		version_dates: versionsOf(portfolio.id, versions).map(
			(version) => version.priced_on,
		),
		is_test: true,
	}
}

export function attribution(
	portfolio: PortfolioRecord,
	versions: VersionRecord[],
	period: AttributionPeriod,
): AttributionResponse {
	const version = currentVersion(portfolio.id, versions)
	if (!version) throw new Error('Portfolio has no versions')
	const to = today()
	const days = attributionDays[period]
	const candidate =
		days === null ? version.priced_on : businessDaysAgo(days, to)
	const from = candidate < version.priced_on ? version.priced_on : candidate
	const fxFrom = fxOn(from)
	const fxTo = fxOn(to)
	const rows = version.positions.map((position) => {
		const priceFrom = priceOn(position.ticker, from)
		const priceTo = priceOn(position.ticker, to)
		const start = position.quantity * priceFrom * fxFrom
		const end = position.quantity * priceTo * fxTo
		return {
			ticker: position.ticker,
			start,
			end,
			price: position.quantity * (priceTo - priceFrom) * fxFrom,
			fx: position.quantity * priceTo * (fxTo - fxFrom),
		}
	})
	const start = sum(rows.map((row) => row.start))
	const end = sum(rows.map((row) => row.end))
	return {
		period,
		from,
		to,
		start_value_kzt: kzt(start),
		end_value_kzt: kzt(end),
		change_kzt: kzt(end - start),
		change_pct: changePct(start, end),
		price_effect_kzt: kzt(sum(rows.map((row) => row.price))),
		fx_effect_kzt: kzt(sum(rows.map((row) => row.fx))),
		usd_kzt_start: usd(fxFrom),
		usd_kzt_end: usd(fxTo),
		positions: rows.map((row) => ({
			ticker: row.ticker,
			start_value_kzt: kzt(row.start),
			end_value_kzt: kzt(row.end),
			change_kzt: kzt(row.end - row.start),
			price_effect_kzt: kzt(row.price),
			fx_effect_kzt: kzt(row.fx),
			contribution_pct: start
				? round(((row.end - row.start) / start) * 100, 2)
				: 0,
		})),
		is_test: true,
	}
}

function limitStatus(drawdown: number | null, maxLoss: number | null) {
	if (drawdown === null || maxLoss === null) return 'UNKNOWN'
	if (drawdown >= maxLoss) return 'ABOVE'
	if (drawdown >= maxLoss * NEAR_LIMIT_SHARE) return 'NEAR'
	return 'WITHIN'
}

function breakdown(items: { name: string; weight: number }[]) {
	const grouped = new Map<string, number>()
	for (const item of items)
		grouped.set(item.name, (grouped.get(item.name) ?? 0) + item.weight)
	return [...grouped]
		.map(([name, weight]) => ({ name, weight_pct: round(weight * 100, 2) }))
		.sort((left, right) => right.weight_pct - left.weight_pct)
}

export function risk(
	portfolio: PortfolioRecord,
	versions: VersionRecord[],
	maxLossPct: number | null,
): RiskResponse {
	const version = currentVersion(portfolio.id, versions)
	if (!version) throw new Error('Portfolio has no versions')
	const items = positions(version)
	const holdings = holdingsFromWeights(
		items.map((item) => ({ ticker: item.ticker, weight: item.current_weight })),
	)
	const instrumentHistory = holdings.map((holding) =>
		annualVolatility(
			lastYear(
				fxSeries().map((point) => ({
					date: point.date,
					value: priceOn(holding.instrument.ticker, point.date),
				})),
			).map((point) => point.value),
		),
	)
	const portfolioHistory = lastYear(
		fxSeries().map((point) => ({
			date: point.date,
			value: valueOn(version, point.date),
		})),
	).map((point) => point.value)
	const drawdown = maxDrawdown(portfolioHistory)
	const weights = items.map((item) => item.current_weight)
	const concentration = hhi(weights)
	const top = items.reduce<PositionResponse | undefined>(
		(best, item) =>
			!best || item.current_weight > best.current_weight ? item : best,
		undefined,
	)
	const contributions = riskContributions(holdings)
	const horizon = portfolio.observation.horizon_months ?? 12
	return {
		as_of: today(),
		model: metrics(holdings, horizon),
		historical: {
			volatility_1y_pct: annualVolatility(portfolioHistory),
			max_drawdown_1y_pct: drawdown,
			return_1y_pct: portfolioHistory.length
				? changePct(portfolioHistory[0] ?? 0, portfolioHistory.at(-1) ?? 0)
				: null,
		},
		max_loss_pct: maxLossPct,
		limit_status: limitStatus(drawdown, maxLossPct),
		concentration: {
			top_ticker: top?.ticker ?? null,
			top_weight_pct: round((top?.current_weight ?? 0) * 100, 2),
			hhi: concentration,
			effective_positions: concentration ? round(1 / concentration, 1) : 0,
		},
		sectors: breakdown(
			items.map((item) => ({
				name: item.sector ?? 'Другое',
				weight: item.current_weight,
			})),
		),
		types: breakdown(
			items.map((item) => ({
				name: item.type === 'ETF' ? 'ETF' : 'Акции',
				weight: item.current_weight,
			})),
		),
		contributions: items.map((item, index) => ({
			ticker: item.ticker,
			weight_pct: round(item.current_weight * 100, 2),
			volatility_1y_pct: instrumentHistory[index] ?? null,
			risk_contribution_pct: contributions[index] ?? 0,
		})),
		is_test: true,
	}
}

interface NewVersion {
	portfolioId: string
	version: number
	source: VersionRecord['source']
	capitalKzt: number
	pricedOn: string
	weights: { ticker: string; weight: number }[]
	horizonMonths: number
	analysisRunId?: string | null
	optimizationRunId?: string | null
	createdAt?: string
	cashKzt?: number
}

export function createVersion(input: NewVersion): VersionRecord {
	const fx = fxOn(input.pricedOn)
	const holdings = holdingsFromWeights(input.weights)
	return {
		id: uuid(),
		portfolio_id: input.portfolioId,
		version: input.version,
		source: input.source,
		capital_kzt: kzt(input.capitalKzt),
		priced_on: input.pricedOn,
		usd_kzt: usd(fx),
		analysis_run_id: input.analysisRunId ?? null,
		optimization_run_id: input.optimizationRunId ?? null,
		is_test: true,
		created_at: input.createdAt ?? nowIso(),
		cash_kzt: kzt(input.cashKzt ?? 0),
		contribution_kzt: kzt(0),
		reason: null,
		within_limits: null,
		positions: input.weights.map((item) => {
			const price = priceOn(item.ticker, input.pricedOn)
			return {
				ticker: item.ticker,
				weight: item.weight,
				entry_price_usd: price,
				quantity: price ? (input.capitalKzt * item.weight) / fx / price : 0,
			}
		}),
		metrics: holdings.length ? metrics(holdings, input.horizonMonths) : null,
	}
}
