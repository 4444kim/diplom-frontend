import type {
	CreateRunRequest,
	OutcomeResponse,
	RunResponse,
	RunSummaryResponse,
} from '@/shared/api/contract'
import { http } from '@/shared/api/http'
import type { RunFilter } from '../lib/status'

export const analysisApi = {
	create: (body: CreateRunRequest, idempotencyKey: string) =>
		http.data<RunResponse>('/analysis-runs', {
			method: 'POST',
			body,
			idempotencyKey,
		}),
	list: (status: RunFilter, signal?: AbortSignal) =>
		http.page<RunSummaryResponse>('/analysis-runs', {
			signal,
			query: { status: status === 'ALL' ? undefined : status, page_size: 50 },
		}),
	get: (runId: string, signal?: AbortSignal) =>
		http.data<RunResponse>(`/analysis-runs/${runId}`, { signal }),
	cancel: (runId: string) =>
		http.data<RunResponse>(`/analysis-runs/${runId}/cancel`, {
			method: 'POST',
		}),
	outcome: (runId: string, signal?: AbortSignal) =>
		http.data<OutcomeResponse>(`/analysis-runs/${runId}/outcome`, { signal }),
}
