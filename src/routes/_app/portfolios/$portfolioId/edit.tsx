import { createFileRoute } from '@tanstack/react-router'
import { scenarioSearchSchema } from '@/modules/portfolio/search'
import { ScenarioPage } from '@/pages/portfolios/ScenarioPage'

export const Route = createFileRoute('/_app/portfolios/$portfolioId/edit')({
	validateSearch: scenarioSearchSchema,
	component: ScenarioPage,
})
