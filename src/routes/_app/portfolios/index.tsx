import { createFileRoute } from '@tanstack/react-router'
import { PortfoliosPage } from '@/pages/portfolios/PortfoliosPage'

export const Route = createFileRoute('/_app/portfolios/')({
	component: PortfoliosPage,
})
