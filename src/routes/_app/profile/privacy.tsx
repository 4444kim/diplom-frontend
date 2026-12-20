import { createFileRoute } from '@tanstack/react-router'
import { PrivacyPage } from '@/pages/profile/PrivacyPage'

export const Route = createFileRoute('/_app/profile/privacy')({
	component: PrivacyPage,
})
