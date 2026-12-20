import { PageHeader } from '@/shared/components/elements/PageHeader'
import { MethodologyView } from '@/modules/account'

export function AdminDataPage() {
	return (
		<div className="flex flex-col gap-6">
			<PageHeader title="Данные и модель" />
			<MethodologyView />
		</div>
	)
}
