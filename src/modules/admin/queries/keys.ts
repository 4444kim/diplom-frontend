import { queryOptions } from '@tanstack/react-query'
import { adminApi } from '../api/admin.api'

export const adminKeys = {
	all: ['admin'] as const,
	overview: () => [...adminKeys.all, 'overview'] as const,
	users: () => [...adminKeys.all, 'users'] as const,
}

export const overviewQuery = () =>
	queryOptions({
		queryKey: adminKeys.overview(),
		queryFn: ({ signal }) => adminApi.overview(signal),
	})

export const usersQuery = () =>
	queryOptions({
		queryKey: adminKeys.users(),
		queryFn: ({ signal }) => adminApi.users(signal),
	})
