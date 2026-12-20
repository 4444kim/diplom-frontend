import { createFileRoute } from '@tanstack/react-router'
import { marketSearchSchema } from '@/modules/market/search'
import { MarketPage } from '@/pages/market/MarketPage'

export const Route = createFileRoute('/_app/market/')({
	validateSearch: marketSearchSchema,
	component: MarketPage,
})
