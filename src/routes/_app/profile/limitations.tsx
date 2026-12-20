import { createFileRoute } from '@tanstack/react-router'
import { LimitationsPage } from '@/pages/profile/LimitationsPage'

export const Route = createFileRoute('/_app/profile/limitations')({
	component: LimitationsPage,
})
