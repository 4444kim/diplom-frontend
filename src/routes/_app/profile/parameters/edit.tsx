import { createFileRoute } from '@tanstack/react-router'
import { ParametersEditPage } from '@/pages/profile/ParametersEditPage'

export const Route = createFileRoute('/_app/profile/parameters/edit')({
	component: ParametersEditPage,
})
