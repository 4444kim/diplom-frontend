import { createFileRoute } from '@tanstack/react-router'
import { HoldingsPage } from '@/pages/portfolios/HoldingsPage'

export const Route = createFileRoute('/_app/portfolios/holdings')({
	component: HoldingsPage,
})
