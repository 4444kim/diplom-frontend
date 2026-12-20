import { createFileRoute } from '@tanstack/react-router'
import { AdminAccountPage } from '@/pages/admin/AdminAccountPage'

export const Route = createFileRoute('/_admin/admin/account')({
	component: AdminAccountPage,
})
