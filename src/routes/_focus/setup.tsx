import { createFileRoute } from '@tanstack/react-router'
import { requireNoProfile } from '@/app/router/guards'
import { SetupPage } from '@/pages/onboarding/SetupPage'

export const Route = createFileRoute('/_focus/setup')({
	beforeLoad: requireNoProfile,
	component: SetupPage,
})
