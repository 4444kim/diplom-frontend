import { queryOptions } from '@tanstack/react-query'
import { methodologyApi } from '../api/methodology.api'

export const methodologyKeys = {
	all: ['methodology'] as const,
	sources: () => [...methodologyKeys.all, 'sources'] as const,
	model: () => [...methodologyKeys.all, 'model'] as const,
}

export const dataSourcesQuery = () =>
	queryOptions({
		queryKey: methodologyKeys.sources(),
		queryFn: ({ signal }) => methodologyApi.dataSources(signal),
	})

export const modelInfoQuery = () =>
	queryOptions({
		queryKey: methodologyKeys.model(),
		queryFn: ({ signal }) => methodologyApi.modelInfo(signal),
		staleTime: Infinity,
	})
