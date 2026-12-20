import type {
	ReportDocumentResponse,
	ReportRequest,
	ReportResponse,
} from '@/shared/api/contract'
import { http } from '@/shared/api/http'

export const reportApi = {
	preview: (body: ReportRequest, signal?: AbortSignal) =>
		http.data<ReportDocumentResponse>('/reports/preview', {
			method: 'POST',
			body,
			signal,
		}),
	create: (body: ReportRequest, idempotencyKey: string) =>
		http.data<ReportResponse>('/reports', {
			method: 'POST',
			body,
			idempotencyKey,
		}),
}
