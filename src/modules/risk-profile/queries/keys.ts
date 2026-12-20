import { queryOptions } from '@tanstack/react-query'
import { profileApi } from '../api/profile.api'

export const profileKeys = {
	all: ['profiles'] as const,
	current: () => [...profileKeys.all, 'current'] as const,
	history: () => [...profileKeys.all, 'history'] as const,
}

export const currentProfileQuery = () =>
	queryOptions({
		queryKey: profileKeys.current(),
		queryFn: ({ signal }) => profileApi.current(signal),
		staleTime: 5 * 60_000,
	})

export const profileHistoryQuery = () =>
	queryOptions({
		queryKey: profileKeys.history(),
		queryFn: ({ signal }) => profileApi.history(signal),
	})
