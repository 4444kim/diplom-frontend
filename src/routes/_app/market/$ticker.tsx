import { createFileRoute } from '@tanstack/react-router'
import { instrumentSearchSchema } from '@/modules/market/search'
import { InstrumentPage } from '@/pages/market/InstrumentPage'

export const Route = createFileRoute('/_app/market/$ticker')({
	validateSearch: instrumentSearchSchema,
	component: InstrumentPage,
})
