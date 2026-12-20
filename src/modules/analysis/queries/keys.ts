import { queryOptions } from '@tanstack/react-query'
import { analysisApi } from '../api/analysis.api'
import { isPendingStatus, type RunFilter } from '../lib/status'

const POLL_INTERVAL_MS = 1500

export const analysisKeys = {
	all: ['analysis-runs'] as const,
	lists: () => [...analysisKeys.all, 'list'] as const,
	list: (status: RunFilter) => [...analysisKeys.lists(), status] as const,
	run: (runId: string) => [...analysisKeys.all, 'run', runId] as const,
	outcome: (runId: string) => [...analysisKeys.run(runId), 'outcome'] as const,
}

export const runsQuery = (status: RunFilter) =>
	queryOptions({
		queryKey: analysisKeys.list(status),
		queryFn: ({ signal }) => analysisApi.list(status, signal),
	})

export const runQuery = (runId: string) =>
	queryOptions({
		queryKey: analysisKeys.run(runId),
		queryFn: ({ signal }) => analysisApi.get(runId, signal),
		refetchInterval: (query) => {
			const status = query.state.data?.status
			return status && isPendingStatus(status) ? POLL_INTERVAL_MS : false
		},
	})

export const outcomeQuery = (runId: string) =>
	queryOptions({
		queryKey: analysisKeys.outcome(runId),
		queryFn: ({ signal }) => analysisApi.outcome(runId, signal),
	})
