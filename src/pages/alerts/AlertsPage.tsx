import { PageHeader } from '@/shared/components/elements/PageHeader'
import { AlertFeed } from '@/modules/alerts'

export function AlertsPage() {
	return (
		<div className="flex flex-col gap-6">
			<PageHeader title="Уведомления" />
			<AlertFeed />
		</div>
	)
}
