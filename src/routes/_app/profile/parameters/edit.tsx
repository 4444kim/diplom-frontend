import { createFileRoute } from '@tanstack/react-router'
import { parametersEditSearchSchema } from '@/modules/risk-profile/search'
import { ParametersEditPage } from '@/pages/profile/ParametersEditPage'

export const Route = createFileRoute('/_app/profile/parameters/edit')({
	validateSearch: parametersEditSearchSchema,
	component: ParametersEditPage,
})
