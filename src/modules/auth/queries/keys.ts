import { queryOptions } from '@tanstack/react-query'
import { authApi } from '../api/auth.api'

export const accountKeys = {
	all: ['account'] as const,
}

export const accountQuery = () =>
	queryOptions({
		queryKey: accountKeys.all,
		queryFn: ({ signal }) => authApi.account(signal),
		staleTime: Infinity,
	})
