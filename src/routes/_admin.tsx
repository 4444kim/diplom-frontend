import { createFileRoute } from '@tanstack/react-router'
import { AdminLayout } from '@/app/layout/AdminLayout'
import { requireAdmin } from '@/app/router/guards'

export const Route = createFileRoute('/_admin')({
	beforeLoad: requireAdmin,
	component: AdminLayout,
})
