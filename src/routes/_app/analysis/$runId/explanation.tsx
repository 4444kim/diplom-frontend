import { createFileRoute } from '@tanstack/react-router'
import { ExplanationPage } from '@/pages/analysis/ExplanationPage'

export const Route = createFileRoute('/_app/analysis/$runId/explanation')({
	component: ExplanationPage,
})
