import type {
	InstrumentDetailResponse,
	InstrumentResponse,
	InstrumentStatsResponse,
	SeriesPointResponse,
} from '@/shared/api/contract'
import { addDays, isWeekend, parseDate, toIsoDate, today } from '../lib/dates'
import { round, usd } from '../lib/money'
import { normal, seededRandom } from '../lib/random'
import { findInstrument, type MockInstrument } from './instruments'

const TRADING_DAYS = 252
const FX_LATEST = 512.4
const seriesCache = new Map<string, SeriesPointResponse[]>()

function businessDates(from: string, to: string) {
	const dates: string[] = []
	for (let date = from; date <= to; date = addDays(date, 1)) {
		if (!isWeekend(parseDate(date))) dates.push(date)
	}
	return dates
}

function randomWalk(
	key: string,
	end: number,
	drift: number,
	volatility: number,
	years: number,
) {
	const cacheKey = `${key}:${today()}`
	const cached = seriesCache.get(cacheKey)
	if (cached) return cached
	const last = today()
	const first = toIsoDate(
		new Date(parseDate(last).getTime() - years * 365 * 86_400_000),
	)
	const dates = businessDates(first, last)
	const random = seededRandom(key)
	const step = volatility / Math.sqrt(TRADING_DAYS)
	const mean =
		drift / TRADING_DAYS - (volatility * volatility) / (2 * TRADING_DAYS)
	let level = 0
	const levels = dates.map(() => (level += mean + step * normal(random)))
	const shift = levels[levels.length - 1] ?? 0
	const points = dates.map((date, index) => ({
		date,
		value: round(end * Math.exp((levels[index] ?? 0) - shift), 4),
	}))
	seriesCache.set(cacheKey, points)
	return points
}

export const priceSeries = (instrument: MockInstrument) =>
	randomWalk(
		instrument.ticker,
		instrument.price,
		instrument.drift,
		instrument.volatility,
		instrument.historyYears,
	)

export const fxSeries = () => randomWalk('USD_KZT', FX_LATEST, 0.04, 0.07, 4)

export function valueOn(points: SeriesPointResponse[], date: string) {
	let found = points[0]?.value ?? 0
	for (const point of points) {
		if (point.date > date) break
		found = point.value
	}
	return found
}

export const fxOn = (date: string) => valueOn(fxSeries(), date)

export function priceOn(ticker: string, date: string) {
	const instrument = findInstrument(ticker)
	return instrument ? valueOn(priceSeries(instrument), date) : 0
}

export function previousPoint(points: SeriesPointResponse[]) {
	return points[points.length - 2] ?? points[points.length - 1]
}

export function changePct(from: number, to: number) {
	return from === 0 ? 0 : round(((to - from) / from) * 100, 2)
}

export function annualVolatility(values: number[]) {
	if (values.length < 3) return null
	const returns = values
		.slice(1)
		.map((value, index) => Math.log(value / (values[index] ?? value)))
	const mean =
		returns.reduce((total, value) => total + value, 0) / returns.length
	const variance =
		returns.reduce((total, value) => total + (value - mean) ** 2, 0) /
		(returns.length - 1)
	return round(Math.sqrt(variance * TRADING_DAYS) * 100, 2)
}

export function maxDrawdown(values: number[]) {
	if (values.length < 2) return null
	let peak = values[0] ?? 0
	let drawdown = 0
	for (const value of values) {
		peak = Math.max(peak, value)
		if (peak > 0) drawdown = Math.max(drawdown, (peak - value) / peak)
	}
	return round(drawdown * 100, 2)
}

export function lastYear(points: SeriesPointResponse[]) {
	const from = toIsoDate(
		new Date(parseDate(today()).getTime() - 365 * 86_400_000),
	)
	return points.filter((point) => point.date >= from)
}

export function instrumentSummary(
	instrument: MockInstrument,
	inWatchlist: boolean,
): InstrumentResponse {
	const points = priceSeries(instrument)
	const last = points[points.length - 1]
	const previous = previousPoint(points)
	const year = lastYear(points).map((point) => point.value)
	const volatility = annualVolatility(year)
	return {
		ticker: instrument.ticker,
		name: instrument.name,
		type: instrument.type,
		exchange: instrument.exchange,
		sector: instrument.sector,
		logo_url: null,
		last_price_usd: last ? usd(last.value) : null,
		change_1d_pct:
			last && previous ? changePct(previous.value, last.value) : null,
		as_of: last?.date ?? null,
		provider: 'TEST',
		is_test: true,
		in_watchlist: inWatchlist,
		return_1y_pct:
			points.length >= TRADING_DAYS && year.length
				? changePct(year[0] ?? 0, year[year.length - 1] ?? 0)
				: null,
		volatility_1y_pct: volatility,
		risk_level: riskLevel(volatility),
		spark: points.slice(-30).map((point) => point.value),
	}
}

/** Уровень риска по годовой волатильности: до 15 % — низкий, до 30 % — средний. */
export function riskLevel(volatility: number | null) {
	if (volatility === null) return null
	if (volatility < 15) return 'LOW' as const
	if (volatility < 30) return 'MEDIUM' as const
	return 'HIGH' as const
}

export function instrumentStats(
	instrument: MockInstrument,
): InstrumentStatsResponse {
	const points = priceSeries(instrument)
	const year = lastYear(points).map((point) => point.value)
	const enough = points.length >= TRADING_DAYS
	return {
		high_52w_usd: year.length ? usd(Math.max(...year)) : null,
		low_52w_usd: year.length ? usd(Math.min(...year)) : null,
		return_1y_pct:
			enough && year.length
				? changePct(year[0] ?? 0, year[year.length - 1] ?? 0)
				: null,
		volatility_1y_pct: annualVolatility(year),
		max_drawdown_1y_pct: maxDrawdown(year),
		history_from: points[0]?.date ?? null,
		bars_count: points.length,
		enough_history: enough,
	}
}

export function instrumentDetail(
	instrument: MockInstrument,
	inWatchlist: boolean,
): InstrumentDetailResponse {
	return {
		...instrumentSummary(instrument, inWatchlist),
		country: instrument.country,
		currency: 'USD',
		stats: instrumentStats(instrument),
	}
}

export const hasEnoughHistory = (instrument: MockInstrument) =>
	priceSeries(instrument).length >= TRADING_DAYS
