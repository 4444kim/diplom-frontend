import type { MarketSearch } from '../search'

export type InstrumentType = 'STOCK' | 'ETF'
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH'
export type SortKey = 'ticker' | 'change' | 'price' | 'return_1y' | 'volatility'
export type SortOrder = 'asc' | 'desc'
export type PricePeriod = '1M' | '3M' | '1Y' | '3Y' | 'ALL'

export interface InstrumentFilters {
	query: string
	type: InstrumentType | null
	sector: string | null
	risk: RiskLevel | null
	sort: SortKey
	order: SortOrder
	watchlist: boolean
}

/** Естественное направление: для доходности и изменения — сначала большие, для риска — сначала спокойные. */
export const defaultOrder: Record<SortKey, SortOrder> = {
	ticker: 'asc',
	change: 'desc',
	price: 'desc',
	return_1y: 'desc',
	volatility: 'asc',
}

export const sortOptions: { value: SortKey; label: string }[] = [
	{ value: 'ticker', label: 'По тикеру' },
	{ value: 'change', label: 'По изменению за день' },
	{ value: 'return_1y', label: 'По доходности за год' },
	{ value: 'volatility', label: 'По волатильности' },
	{ value: 'price', label: 'По цене' },
]

/** Ключ сортировки фронта → параметр API. */
export const sortParam: Record<SortKey, string> = {
	ticker: 'ticker',
	change: 'change_1d',
	price: 'price',
	return_1y: 'return_1y',
	volatility: 'volatility',
}

export const pricePeriods: { value: PricePeriod; label: string }[] = [
	{ value: '1M', label: '1М' },
	{ value: '3M', label: '3М' },
	{ value: '1Y', label: '1Г' },
	{ value: '3Y', label: '3Г' },
	{ value: 'ALL', label: 'Всё' },
]

export const typeLabels: Record<InstrumentType, string> = {
	STOCK: 'Акция',
	ETF: 'ETF',
}

export const riskLabels: Record<RiskLevel, string> = {
	LOW: 'Низкий',
	MEDIUM: 'Средний',
	HIGH: 'Высокий',
}

export function filtersFromSearch(search: MarketSearch): InstrumentFilters {
	const sort = search.sort ?? 'ticker'
	return {
		query: search.q ?? '',
		type: search.type ?? null,
		sector: search.sector ?? null,
		risk: search.risk ?? null,
		sort,
		order: search.order ?? defaultOrder[sort],
		watchlist: search.tab === 'watchlist',
	}
}

export const activeFilterCount = (filters: InstrumentFilters) =>
	[filters.sector, filters.risk].filter(Boolean).length
