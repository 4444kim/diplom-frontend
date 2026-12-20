import { createFileRoute } from '@tanstack/react-router'
import { OptimizePage } from '@/pages/portfolios/OptimizePage'

export const Route = createFileRoute('/_app/portfolios/$portfolioId/optimize/')(
	{
		component: OptimizePage,
	},
)
