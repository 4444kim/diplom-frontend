import { createFileRoute } from '@tanstack/react-router'
import { authSearchSchema } from '@/modules/auth/search'
import { LoginPage } from '@/pages/auth/LoginPage'

export const Route = createFileRoute('/_auth/login')({
	validateSearch: authSearchSchema,
	component: LoginPage,
})
