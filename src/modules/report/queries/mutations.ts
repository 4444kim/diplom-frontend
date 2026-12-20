import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { ReportRequest } from '@/shared/api/contract'
import { errorMessage } from '@/shared/api/errors'
import { reportApi } from '../api/report.api'

export const useCreateReport = () =>
	useMutation({
		mutationFn: ({
			body,
			idempotencyKey,
		}: {
			body: ReportRequest
			idempotencyKey: string
		}) => reportApi.create(body, idempotencyKey),
		onSuccess: () => window.print(),
		onError: (error) => toast.error(errorMessage(error)),
	})
