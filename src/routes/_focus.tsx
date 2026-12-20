import { createFileRoute } from '@tanstack/react-router'
import { requireAuth } from '@/app/router/guards'
import { FocusLayout } from '@/app/layout/FocusLayout'

export const Route = createFileRoute('/_focus')({
	beforeLoad: requireAuth,
	component: FocusLayout,
})
