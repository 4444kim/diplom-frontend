import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { InstrumentFilters, PricePeriod } from '../lib/filters'
import {
	assessmentQuery,
	filtersQuery,
	instrumentQuery,
	instrumentsQuery,
	pricesQuery,
} from './keys'

export const useInstruments = (filters: InstrumentFilters) =>
	useQuery({ ...instrumentsQuery(filters), placeholderData: keepPreviousData })

export const useInstrumentFilters = () => useQuery(filtersQuery())

export const useInstrument = (ticker: string) =>
	useQuery(instrumentQuery(ticker))

export const usePrices = (ticker: string, period: PricePeriod) =>
	useQuery({
		...pricesQuery(ticker, period),
		placeholderData: keepPreviousData,
	})

export const useAssessment = (ticker: string, enabled: boolean) =>
	useQuery({ ...assessmentQuery(ticker), enabled })
