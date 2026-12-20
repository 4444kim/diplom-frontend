import { PageHeader } from '@/shared/components/elements/PageHeader'
import { PrivacyView } from '@/modules/account'

export function PrivacyPage() {
	return (
		<div className="flex max-w-2xl flex-col gap-6">
			<PageHeader
				backTo={{ to: '/profile' }}
				title="Конфиденциальность"
			/>
			<PrivacyView />
		</div>
	)
}
