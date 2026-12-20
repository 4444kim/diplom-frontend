import { createFileRoute } from '@tanstack/react-router'
import { WelcomePage } from '@/pages/auth/WelcomePage'

export const Route = createFileRoute('/_auth/welcome')({
	component: WelcomePage,
})
