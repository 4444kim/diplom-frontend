import { createFileRoute } from '@tanstack/react-router'
import { AdminDataPage } from '@/pages/admin/AdminDataPage'

export const Route = createFileRoute('/_admin/admin/data')({
	component: AdminDataPage,
})
