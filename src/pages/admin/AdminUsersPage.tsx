import { PageHeader } from '@/shared/components/elements/PageHeader'
import { AdminUsers } from '@/modules/admin'

export function AdminUsersPage() {
	return (
		<div className="flex flex-col gap-6">
			<PageHeader title="Пользователи" />
			<AdminUsers />
		</div>
	)
}
