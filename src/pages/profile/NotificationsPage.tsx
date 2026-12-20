import { PageHeader } from '@/shared/components/elements/PageHeader'
import { NotificationSettings } from '@/modules/alerts'

export function NotificationsPage() {
	return (
		<div className="flex max-w-2xl flex-col gap-6">
			<PageHeader
				backTo={{ to: '/profile' }}
				title="Уведомления"
			/>
			<NotificationSettings />
		</div>
	)
}
