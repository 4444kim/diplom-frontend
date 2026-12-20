import { PageHeader } from '@/shared/components/elements/PageHeader'
import { AdminOverview } from '@/modules/admin'

export function AdminOverviewPage() {
	return (
		<div className="flex flex-col gap-6">
			<PageHeader title="Обзор платформы" />
			<AdminOverview />
		</div>
	)
}
