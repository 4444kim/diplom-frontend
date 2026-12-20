import { useParams } from '@tanstack/react-router'
import { OptimizationSetup } from '@/modules/portfolio'

export function OptimizePage() {
	const { portfolioId } = useParams({
		from: '/_app/portfolios/$portfolioId/optimize/',
	})
	return <OptimizationSetup portfolioId={portfolioId} />
}
