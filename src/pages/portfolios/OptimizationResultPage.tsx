import { useParams } from '@tanstack/react-router'
import { OptimizationResult } from '@/modules/portfolio'

export function OptimizationResultPage() {
	const { portfolioId, runId } = useParams({
		from: '/_app/portfolios/$portfolioId/optimize/$runId',
	})
	return (
		<OptimizationResult
			portfolioId={portfolioId}
			runId={runId}
		/>
	)
}
