import { createFileRoute } from '@tanstack/react-router'
import { AdminUsersPage } from '@/pages/admin/AdminUsersPage'

export const Route = createFileRoute('/_admin/admin/users')({
	component: AdminUsersPage,
})
