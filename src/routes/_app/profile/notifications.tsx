import { createFileRoute } from '@tanstack/react-router'
import { NotificationsPage } from '@/pages/profile/NotificationsPage'

export const Route = createFileRoute('/_app/profile/notifications')({
	component: NotificationsPage,
})
