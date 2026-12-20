import { createFileRoute } from '@tanstack/react-router'
import { ImportReviewPage } from '@/pages/portfolios/ImportReviewPage'

export const Route = createFileRoute('/_app/portfolios/import/$importId')({
	component: ImportReviewPage,
})
