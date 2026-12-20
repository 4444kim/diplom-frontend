import { useParams, useSearch } from '@tanstack/react-router'
import { ScenarioEditor } from '@/modules/portfolio'

export function ScenarioPage() {
	const { portfolioId } = useParams({
		from: '/_app/portfolios/$portfolioId/edit',
	})
	const { add, from } = useSearch({
		from: '/_app/portfolios/$portfolioId/edit',
	})
	return (
		<ScenarioEditor
			portfolioId={portfolioId}
			addTicker={add}
			fromVersionId={from}
		/>
	)
}
