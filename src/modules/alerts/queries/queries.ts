import { useQuery } from '@tanstack/react-query'
import { alertsQuery, settingsQuery, unreadQuery } from './keys'

export const useAlerts = (unread: boolean) => useQuery(alertsQuery(unread))

export const useUnreadCount = () => useQuery(unreadQuery())

export const useNotificationSettings = () => useQuery(settingsQuery())
