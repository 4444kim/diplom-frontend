import { PageHeader } from '@/shared/components/elements/PageHeader'
import { LimitationsView } from '@/modules/account'

export function LimitationsPage() {
	return (
		<div className="flex max-w-2xl flex-col gap-6">
			<PageHeader
				backTo={{ to: '/profile' }}
				title="Ограничения сервиса"
			/>
			<LimitationsView />
		</div>
	)
}
