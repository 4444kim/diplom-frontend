import { useParams } from '@tanstack/react-router'
import { RunExplanation } from '@/modules/analysis'

export function ExplanationPage() {
	const { runId } = useParams({ from: '/_app/analysis/$runId/explanation' })
	return <RunExplanation runId={runId} />
}
