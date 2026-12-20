import { useParams } from '@tanstack/react-router'
import { PortfolioOverview } from '@/modules/portfolio'

export function PortfolioPage() {
	const { portfolioId } = useParams({ from: '/_app/portfolios/$portfolioId/' })
	return <PortfolioOverview portfolioId={portfolioId} />
}
