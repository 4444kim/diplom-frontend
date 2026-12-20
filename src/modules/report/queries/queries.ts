import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { SectionCode } from '../lib/sections'
import { previewQuery } from './keys'

export const useReportPreview = (runId: string, sections: SectionCode[]) =>
	useQuery({
		...previewQuery(runId, sections),
		enabled: sections.length > 0,
		placeholderData: keepPreviousData,
	})
