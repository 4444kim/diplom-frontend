import { createFileRoute } from '@tanstack/react-router'
import { InstrumentPage } from '@/pages/market/InstrumentPage'

export const Route = createFileRoute('/_app/market/$ticker')({
	component: InstrumentPage,
})
