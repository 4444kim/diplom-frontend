import { createFileRoute } from '@tanstack/react-router'
import { HistoryPage } from '@/pages/analysis/HistoryPage'

export const Route = createFileRoute('/_app/analysis/history')({
	component: HistoryPage,
})
