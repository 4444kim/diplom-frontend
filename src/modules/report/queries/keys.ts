import { queryOptions } from '@tanstack/react-query'
import { reportApi } from '../api/report.api'
import type { SectionCode } from '../lib/sections'

export const reportKeys = {
	all: ['reports'] as const,
	preview: (runId: string, sections: SectionCode[]) =>
		[...reportKeys.all, 'preview', runId, sections] as const,
}

export const previewQuery = (runId: string, sections: SectionCode[]) =>
	queryOptions({
		queryKey: reportKeys.preview(runId, sections),
		queryFn: ({ signal }) =>
			reportApi.preview({ analysis_run_id: runId, sections }, signal),
		staleTime: Infinity,
	})
