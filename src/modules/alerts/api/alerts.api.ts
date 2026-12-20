import type {
	AlertResponse,
	NotificationSettingResponse,
	UnreadCountResponse,
	UpdateSettingsRequest,
} from '@/shared/api/contract'
import { http } from '@/shared/api/http'

export const alertsApi = {
	list: (unread: boolean, signal?: AbortSignal) =>
		http.page<AlertResponse>('/alerts', {
			signal,
			query: { unread: unread || undefined, page_size: 50 },
		}),
	unreadCount: (signal?: AbortSignal) =>
		http.data<UnreadCountResponse>('/alerts/unread-count', { signal }),
	read: (id: string) => http.void(`/alerts/${id}/read`, { method: 'POST' }),
	readAll: () => http.void('/alerts/read-all', { method: 'POST' }),
	settings: (signal?: AbortSignal) =>
		http.data<NotificationSettingResponse[]>('/notification-settings', {
			signal,
		}),
	updateSettings: (body: UpdateSettingsRequest) =>
		http.data<NotificationSettingResponse[]>('/notification-settings', {
			method: 'PATCH',
			body,
		}),
}
