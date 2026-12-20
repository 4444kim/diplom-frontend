import { createFileRoute } from '@tanstack/react-router'
import { authSearchSchema } from '@/modules/auth/search'
import { RegisterPage } from '@/pages/auth/RegisterPage'

export const Route = createFileRoute('/_auth/register')({
	validateSearch: authSearchSchema,
	component: RegisterPage,
})
