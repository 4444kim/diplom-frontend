import { PageHeader } from '@/shared/components/elements/PageHeader'
import { MethodologyView } from '@/modules/account'

export function MethodologyPage() {
	return (
		<div className="flex max-w-2xl flex-col gap-6">
			<PageHeader
				backTo={{ to: '/profile' }}
				title="Данные и методика"
			/>
			<MethodologyView />
		</div>
	)
}
