import type {
	AssessmentResponse,
	InstrumentDetailResponse,
	InstrumentFiltersResponse,
	InstrumentResponse,
	PriceSeriesResponse,
} from '@/shared/api/contract'
import { http } from '@/shared/api/http'
import {
	sortParam,
	type InstrumentFilters,
	type PricePeriod,
} from '../lib/filters'

export const marketApi = {
	instruments: (filters: InstrumentFilters, signal?: AbortSignal) =>
		http.page<InstrumentResponse>('/instruments', {
			signal,
			query: {
				query: filters.query,
				type: filters.type,
				sector: filters.sector,
				risk: filters.risk,
				sort: sortParam[filters.sort],
				order: filters.order,
				watchlist: filters.watchlist || undefined,
				page_size: 100,
			},
		}),
	filters: (signal?: AbortSignal) =>
		http.data<InstrumentFiltersResponse>('/instruments/filters', { signal }),
	instrument: (ticker: string, signal?: AbortSignal) =>
		http.data<InstrumentDetailResponse>(`/instruments/${ticker}`, { signal }),
	prices: (ticker: string, period: PricePeriod, signal?: AbortSignal) =>
		http.data<PriceSeriesResponse>(`/instruments/${ticker}/prices`, {
			signal,
			query: { period },
		}),
	assessment: (ticker: string, signal?: AbortSignal) =>
		http.data<AssessmentResponse>(`/instruments/${ticker}/assessment`, {
			signal,
		}),
	watchlist: (signal?: AbortSignal) =>
		http.data<InstrumentResponse[]>('/watchlist', { signal }),
	addToWatchlist: (ticker: string) =>
		http.void(`/watchlist/${ticker}`, { method: 'PUT' }),
	removeFromWatchlist: (ticker: string) =>
		http.void(`/watchlist/${ticker}`, { method: 'DELETE' }),
}
