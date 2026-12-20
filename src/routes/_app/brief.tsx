import { createFileRoute } from '@tanstack/react-router'
import { BriefPage } from '@/pages/home/BriefPage'

export const Route = createFileRoute('/_app/brief')({
	component: BriefPage,
})
