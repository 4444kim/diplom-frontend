import { createFileRoute } from '@tanstack/react-router'
import { ImportPage } from '@/pages/portfolios/ImportPage'

export const Route = createFileRoute('/_app/portfolios/import/')({
	component: ImportPage,
})
