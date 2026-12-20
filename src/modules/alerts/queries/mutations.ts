import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { NotificationSettingResponse } from '@/shared/api/contract'
import { errorMessage } from '@/shared/api/errors'
import { alertsApi } from '../api/alerts.api'
import { alertKeys } from './keys'

export function useMarkRead() {
	const queryClient = useQueryClient()
	return useMutation({
		mutationFn: alertsApi.read,
		onSettled: () => queryClient.invalidateQueries({ queryKey: alertKeys.all }),
	})
}

export function useMarkAllRead() {
	const queryClient = useQueryClient()
	return useMutation({
		mutationFn: alertsApi.readAll,
		onSuccess: () => toast.success('Все события прочитаны'),
		onError: (error) => toast.error(errorMessage(error)),
		onSettled: () => queryClient.invalidateQueries({ queryKey: alertKeys.all }),
	})
}

export function useUpdateSetting() {
	const queryClient = useQueryClient()
	return useMutation({
		mutationFn: (setting: NotificationSettingResponse) =>
			alertsApi.updateSettings({ settings: [setting] }),
		onMutate: async (setting) => {
			await queryClient.cancelQueries({ queryKey: alertKeys.settings() })
			const previous = queryClient.getQueryData<NotificationSettingResponse[]>(
				alertKeys.settings(),
			)
			queryClient.setQueryData<NotificationSettingResponse[]>(
				alertKeys.settings(),
				(items) =>
					items?.map((item) =>
						item.category === setting.category ? setting : item,
					),
			)
			return { previous }
		},
		onError: (error, _, context) => {
			queryClient.setQueryData(alertKeys.settings(), context?.previous)
			toast.error(errorMessage(error))
		},
		onSuccess: (settings) =>
			queryClient.setQueryData(alertKeys.settings(), settings),
	})
}
