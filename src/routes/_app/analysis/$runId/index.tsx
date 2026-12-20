import { createFileRoute } from '@tanstack/react-router'
import { RunPage } from '@/pages/analysis/RunPage'

export const Route = createFileRoute('/_app/analysis/$runId/')({
	component: RunPage,
})
