import { useParams } from '@tanstack/react-router'
import { RunView } from '@/modules/analysis'

export function RunPage() {
	const { runId } = useParams({ from: '/_app/analysis/$runId/' })
	return <RunView runId={runId} />
}
