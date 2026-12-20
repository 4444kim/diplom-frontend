import { createFileRoute } from '@tanstack/react-router'
import { ParametersPage } from '@/pages/profile/ParametersPage'

export const Route = createFileRoute('/_app/profile/parameters/')({
	component: ParametersPage,
})
