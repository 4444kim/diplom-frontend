import { PageHeader } from '@/shared/components/elements/PageHeader'
import { AdminAccount } from '@/modules/admin'

export function AdminAccountPage() {
	return (
		<div className="flex flex-col gap-6">
			<PageHeader title="Аккаунт" />
			<AdminAccount />
		</div>
	)
}
