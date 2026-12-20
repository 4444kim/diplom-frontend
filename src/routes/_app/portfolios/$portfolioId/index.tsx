import { createFileRoute } from '@tanstack/react-router'
import { portfolioSearchSchema } from '@/modules/portfolio/search'
import { PortfolioPage } from '@/pages/portfolios/PortfolioPage'

export const Route = createFileRoute('/_app/portfolios/$portfolioId/')({
	validateSearch: portfolioSearchSchema,
	component: PortfolioPage,
})
