import type { MarketSearch } from '../search'

export type InstrumentType = 'STOCK' | 'ETF'
export type SortKey = 'ticker' | 'change' | 'price'
export type PricePeriod = '1M' | '3M' | '6M' | '1Y' | '3Y' | 'ALL'

export interface InstrumentFilters {
	query: string
	type: InstrumentType | null
	sector: string | null
	sort: SortKey
	order: 'asc' | 'desc'
	watchlist: boolean
}

export const sortOptions: {
	value: SortKey
	label: string
	order: 'asc' | 'desc'
}[] = [
	{ value: 'ticker', label: 'По тикеру', order: 'asc' },
	{ value: 'change', label: 'По изменению за день', order: 'desc' },
	{ value: 'price', label: 'По цене', order: 'desc' },
]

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

export function filtersFromSearch(search: MarketSearch): InstrumentFilters {
	const sort =
		sortOptions.find((option) => option.value === search.sort) ?? sortOptions[0]
	return {
		query: search.q ?? '',
		type: search.type ?? null,
		sector: search.sector ?? null,
		sort: sort?.value ?? 'ticker',
		order: sort?.order ?? 'asc',
		watchlist: search.tab === 'watchlist',
	}
}

export const activeFilterCount = (filters: InstrumentFilters) =>
	[filters.sector, filters.sort !== 'ticker' ? filters.sort : null].filter(
		Boolean,
	).length
