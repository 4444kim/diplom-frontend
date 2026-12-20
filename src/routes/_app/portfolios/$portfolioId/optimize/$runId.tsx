import { createFileRoute } from '@tanstack/react-router'
import { OptimizationResultPage } from '@/pages/portfolios/OptimizationResultPage'

export const Route = createFileRoute(
	'/_app/portfolios/$portfolioId/optimize/$runId',
)({
	component: OptimizationResultPage,
})
