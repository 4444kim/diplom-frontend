import { createFileRoute } from '@tanstack/react-router'
import { analysisSetupSearchSchema } from '@/modules/analysis/search'
import { AnalysisSetupPage } from '@/pages/analysis/AnalysisSetupPage'

export const Route = createFileRoute('/_app/analysis/')({
	validateSearch: analysisSetupSearchSchema,
	component: AnalysisSetupPage,
})
