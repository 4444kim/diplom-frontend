import { queryOptions } from '@tanstack/react-query'
import { alertsKey } from '@/shared/api/queryKeys'
import { alertsApi } from '../api/alerts.api'

const UNREAD_POLL_MS = 30_000

export const alertKeys = {
	all: alertsKey,
	list: (unread: boolean) => [...alertsKey, 'list', { unread }] as const,
	unread: () => [...alertsKey, 'unread'] as const,
	settings: () => [...alertsKey, 'settings'] as const,
}

export const alertsQuery = (unread: boolean) =>
	queryOptions({
		queryKey: alertKeys.list(unread),
		queryFn: ({ signal }) => alertsApi.list(unread, signal),
	})

export const unreadQuery = () =>
	queryOptions({
		queryKey: alertKeys.unread(),
		queryFn: ({ signal }) => alertsApi.unreadCount(signal),
		refetchInterval: UNREAD_POLL_MS,
		select: (data) => data.unread,
	})

export const settingsQuery = () =>
	queryOptions({
		queryKey: alertKeys.settings(),
		queryFn: ({ signal }) => alertsApi.settings(signal),
	})
