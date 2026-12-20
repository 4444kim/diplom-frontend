import type { InstrumentResponse } from '@/shared/api/contract'
import { findInstrument, instruments } from '../data/instruments'
import {
	changePct,
	fxSeries,
	instrumentDetail,
	instrumentStats,
	instrumentSummary,
	priceSeries,
	valueOn,
} from '../data/market'
import { db } from '../db/store'
import { MODEL_VERSION } from '../engine/factory'
import { addMonths, today } from '../lib/dates'
import { fail, noContent, notFound, ok, paginate } from '../lib/http'
import { round } from '../lib/money'
import { route, type Context } from '../lib/router'

const periods = ['1M', '3M', '6M', '1Y', '3Y', 'ALL'] as const
type Period = (typeof periods)[number]
const periodMonths: Record<Period, number | null> = {
	'1M': 1,
	'3M': 3,
	'6M': 6,
	'1Y': 12,
	'3Y': 36,
	ALL: null,
}

const sorters: Record<string, (item: InstrumentResponse) => number | string> = {
	ticker: (item) => item.ticker,
	name: (item) => item.name,
	price: (item) => Number(item.last_price_usd ?? 0),
	change: (item) => item.change_1d_pct ?? 0,
	change_1d: (item) => item.change_1d_pct ?? 0,
	return_1y: (item) => item.return_1y_pct ?? -Infinity,
	volatility: (item) => item.volatility_1y_pct ?? Infinity,
}

const watchlistOf = (context: Context) => (db.watchlist[context.user.id] ??= [])

function instrumentOr404(ticker: string) {
	return (
		findInstrument(ticker) ??
		notFound('INSTRUMENT_NOT_FOUND', 'Инструмент не найден')
	)
}

export const marketRoutes = [
	route('GET', '/instruments', (context) => {
		const { query } = context
		const watchlist = watchlistOf(context)
		const search = (query.get('query') ?? '').trim().toLowerCase()
		const sortKey = query.get('sort') ?? 'ticker'
		const direction = query.get('order') === 'desc' ? -1 : 1
		const sorter = sorters[sortKey] ?? sorters.ticker
		const items = instruments
			.map((instrument) =>
				instrumentSummary(instrument, watchlist.includes(instrument.ticker)),
			)
			.filter(
				(item) =>
					!search ||
					`${item.ticker} ${item.name}`.toLowerCase().includes(search),
			)
			.filter((item) => !query.get('type') || item.type === query.get('type'))
			.filter(
				(item) => !query.get('sector') || item.sector === query.get('sector'),
			)
			.filter(
				(item) =>
					!query.get('exchange') || item.exchange === query.get('exchange'),
			)
			.filter(
				(item) => !query.get('risk') || item.risk_level === query.get('risk'),
			)
			.filter((item) => query.get('watchlist') !== 'true' || item.in_watchlist)
			.sort((left, right) => {
				const a = sorter?.(left) ?? 0
				const b = sorter?.(right) ?? 0
				return (a > b ? 1 : a < b ? -1 : 0) * direction
			})
		return paginate(items, query)
	}),
	route('GET', '/instruments/filters', () =>
		ok({
			sectors: [
				...new Set(
					instruments
						.map((item) => item.sector)
						.filter((item): item is string => Boolean(item)),
				),
			].sort(),
			exchanges: [...new Set(instruments.map((item) => item.exchange))].sort(),
			types: ['STOCK', 'ETF'],
		}),
	),
	route('GET', '/instruments/:ticker', (context) => {
		const instrument = instrumentOr404(context.params.ticker ?? '')
		return ok(
			instrumentDetail(
				instrument,
				watchlistOf(context).includes(instrument.ticker),
			),
		)
	}),
	route('GET', '/instruments/:ticker/prices', ({ params, query }) => {
		const instrument = instrumentOr404(params.ticker ?? '')
		const period = (query.get('period') ?? '1Y') as Period
		if (!periods.includes(period))
			fail(422, 'VALIDATION_FAILED', 'Неизвестный период', 'period')
		const currency = query.get('currency') === 'KZT' ? 'KZT' : 'USD'
		const months = periodMonths[period]
		const from = months === null ? '' : addMonths(today(), -months)
		const points = priceSeries(instrument)
			.filter((point) => point.date >= from)
			.map((point) => ({
				date: point.date,
				value:
					currency === 'KZT'
						? round(point.value * valueOn(fxSeries(), point.date), 2)
						: point.value,
			}))
		return ok({
			ticker: instrument.ticker,
			currency,
			period,
			points,
			change_pct:
				points.length > 1
					? changePct(points[0]?.value ?? 0, points.at(-1)?.value ?? 0)
					: null,
			is_test: true,
		})
	}),
	route('GET', '/instruments/:ticker/assessment', ({ params }) => {
		const instrument = instrumentOr404(params.ticker ?? '')
		const stats = instrumentStats(instrument)
		if (!stats.enough_history)
			fail(
				409,
				'INSUFFICIENT_HISTORY',
				'Недостаточно истории для оценки модели',
			)
		const score = instrument.drift / instrument.volatility
		return ok({
			ticker: instrument.ticker,
			signal: score > 0.5 ? 'POSITIVE' : score < 0.3 ? 'NEGATIVE' : 'NEUTRAL',
			expected_return_pct: round(instrument.drift * 100, 2),
			volatility_pct: round(instrument.volatility * 100, 2),
			horizon_months: 12,
			factors: [
				{
					name: 'momentum',
					label: 'Динамика цены за год',
					impact: round(((stats.return_1y_pct ?? 0) / 100) * 0.8, 2),
				},
				{
					name: 'volatility',
					label: 'Волатильность',
					impact: round(-instrument.volatility, 2),
				},
				{
					name: 'drawdown',
					label: 'Глубина просадок',
					impact: round(-((stats.max_drawdown_1y_pct ?? 0) / 100), 2),
				},
				{
					name: 'sector',
					label: 'Отраслевой тренд',
					impact: round(instrument.drift - 0.07, 2),
				},
			],
			as_of: today(),
			model_version: MODEL_VERSION,
			is_test: true,
		})
	}),
	route('GET', '/watchlist', (context) =>
		ok(
			watchlistOf(context)
				.map((ticker) => findInstrument(ticker))
				.filter((item) => item !== undefined)
				.map((instrument) => instrumentSummary(instrument, true)),
		),
	),
	route('PUT', '/watchlist/:ticker', (context) => {
		const instrument = instrumentOr404(context.params.ticker ?? '')
		const watchlist = watchlistOf(context)
		if (!watchlist.includes(instrument.ticker))
			watchlist.push(instrument.ticker)
		return noContent()
	}),
	route('DELETE', '/watchlist/:ticker', (context) => {
		const ticker = (context.params.ticker ?? '').toUpperCase()
		db.watchlist[context.user.id] = watchlistOf(context).filter(
			(item) => item !== ticker,
		)
		return noContent()
	}),
]
