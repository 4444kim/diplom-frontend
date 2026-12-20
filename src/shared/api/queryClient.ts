import { QueryClient } from '@tanstack/react-query'
import { isApiError } from './errors'

export const queryClient = new QueryClient({
	defaultOptions: {
		queries: {
			staleTime: 60_000,
			refetchOnWindowFocus: true,
			retry: (failureCount, error) =>
				failureCount < 1 && !(isApiError(error) && error.status < 500),
		},
		mutations: {
			networkMode: 'always',
		},
	},
})
