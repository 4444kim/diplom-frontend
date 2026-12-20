import { createFileRoute } from '@tanstack/react-router'
import { MethodologyPage } from '@/pages/profile/MethodologyPage'

export const Route = createFileRoute('/_app/profile/methodology')({
	component: MethodologyPage,
})
