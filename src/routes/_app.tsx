import { createFileRoute } from '@tanstack/react-router'
import { requireProfile } from '@/app/router/guards'
import { AppLayout } from '@/app/layout/AppLayout'

export const Route = createFileRoute('/_app')({
	beforeLoad: requireProfile,
	component: AppLayout,
})
