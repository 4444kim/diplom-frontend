import { queryOptions } from '@tanstack/react-query'
import { marketApi } from '../api/market.api'
import type { InstrumentFilters, PricePeriod } from '../lib/filters'

export const marketKeys = {
	all: ['market'] as const,
	instruments: (filters: InstrumentFilters) =>
		[...marketKeys.all, 'instruments', filters] as const,
	filters: () => [...marketKeys.all, 'filters'] as const,
	instrument: (ticker: string) =>
		[...marketKeys.all, 'instrument', ticker] as const,
	prices: (ticker: string, period: PricePeriod) =>
		[...marketKeys.instrument(ticker), 'prices', period] as const,
	assessment: (ticker: string) =>
		[...marketKeys.instrument(ticker), 'assessment'] as const,
	watchlist: () => [...marketKeys.all, 'watchlist'] as const,
}

export const instrumentsQuery = (filters: InstrumentFilters) =>
	queryOptions({
		queryKey: marketKeys.instruments(filters),
		queryFn: ({ signal }) => marketApi.instruments(filters, signal),
	})

export const filtersQuery = () =>
	queryOptions({
		queryKey: marketKeys.filters(),
		queryFn: ({ signal }) => marketApi.filters(signal),
		staleTime: Infinity,
	})

export const instrumentQuery = (ticker: string) =>
	queryOptions({
		queryKey: marketKeys.instrument(ticker),
		queryFn: ({ signal }) => marketApi.instrument(ticker, signal),
	})

export const pricesQuery = (ticker: string, period: PricePeriod) =>
	queryOptions({
		queryKey: marketKeys.prices(ticker, period),
		queryFn: ({ signal }) => marketApi.prices(ticker, period, signal),
		staleTime: 5 * 60_000,
	})

export const assessmentQuery = (ticker: string) =>
	queryOptions({
		queryKey: marketKeys.assessment(ticker),
		queryFn: ({ signal }) => marketApi.assessment(ticker, signal),
		staleTime: 5 * 60_000,
		retry: false,
	})
