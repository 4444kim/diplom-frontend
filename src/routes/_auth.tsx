import { createFileRoute } from '@tanstack/react-router'
import { requireGuest } from '@/app/router/guards'
import { AuthLayout } from '@/app/layout/AuthLayout'

export const Route = createFileRoute('/_auth')({
	beforeLoad: requireGuest,
	component: AuthLayout,
})
