import { queryOptions } from '@tanstack/react-query'
import { homeKey } from '@/shared/api/queryKeys'
import { homeApi } from '../api/home.api'

export const homeKeys = {
	all: homeKey,
	overview: () => [...homeKey, 'overview'] as const,
	brief: () => [...homeKey, 'brief'] as const,
}

export const homeQuery = () =>
	queryOptions({
		queryKey: homeKeys.overview(),
		queryFn: ({ signal }) => homeApi.overview(signal),
	})

export const briefQuery = () =>
	queryOptions({
		queryKey: homeKeys.brief(),
		queryFn: ({ signal }) => homeApi.brief(signal),
		staleTime: 10 * 60_000,
	})
