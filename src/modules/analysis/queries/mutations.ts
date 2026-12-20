import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { CreateRunRequest } from '@/shared/api/contract'
import { errorMessage } from '@/shared/api/errors'
import { homeKey } from '@/shared/api/queryKeys'
import { analysisApi } from '../api/analysis.api'
import { analysisKeys } from './keys'

export function useStartAnalysis() {
	const queryClient = useQueryClient()
	return useMutation({
		mutationFn: ({
			body,
			idempotencyKey,
		}: {
			body: CreateRunRequest
			idempotencyKey: string
		}) => analysisApi.create(body, idempotencyKey),
		onSuccess: (run) => {
			queryClient.setQueryData(analysisKeys.run(run.id), run)
			void queryClient.invalidateQueries({ queryKey: analysisKeys.lists() })
			void queryClient.invalidateQueries({ queryKey: homeKey })
		},
	})
}

export function useCancelRun() {
	const queryClient = useQueryClient()
	return useMutation({
		mutationFn: analysisApi.cancel,
		onSuccess: (run) => {
			queryClient.setQueryData(analysisKeys.run(run.id), run)
			void queryClient.invalidateQueries({ queryKey: analysisKeys.lists() })
			toast.success('Расчёт отменён')
		},
		onError: (error) => toast.error(errorMessage(error)),
	})
}
