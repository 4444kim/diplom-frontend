import { createFileRoute } from '@tanstack/react-router'
import { ReportPage } from '@/pages/analysis/ReportPage'

export const Route = createFileRoute('/_app/analysis/$runId/report')({
	component: ReportPage,
})
