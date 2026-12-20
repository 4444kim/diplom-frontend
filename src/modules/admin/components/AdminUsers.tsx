import { Users } from 'lucide-react'
import { EmptyState } from '@/shared/components/elements/EmptyState'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import { ListSkeleton } from '@/shared/components/elements/Skeletons'
import { formatDate, formatDateTime } from '@/shared/finance/format'
import { Badge } from '@/shared/components/ui/badge'
import { useAdminUsers } from '../queries/queries'

export function AdminUsers() {
	const users = useAdminUsers()

	if (users.isPending) return <ListSkeleton rows={4} />
	if (users.isError)
		return (
			<ErrorState
				error={users.error}
				onRetry={() => void users.refetch()}
			/>
		)
	if (users.data.length === 0)
		return (
			<EmptyState
				icon={Users}
				title="Пользователей нет"
			/>
		)

	return (
		<ul className="flex flex-col divide-y overflow-hidden rounded-lg border bg-card">
			{users.data.map((user) => (
				<li
					key={user.id}
					className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
				>
					<span className="flex min-w-0 flex-col gap-0.5">
						<span className="flex flex-wrap items-center gap-2">
							<span className="truncate font-medium">{user.email}</span>
							<Badge variant={user.role === 'ADMIN' ? 'info' : 'neutral'}>
								{user.role === 'ADMIN' ? 'Администратор' : 'Инвестор'}
							</Badge>
						</span>
						<span className="text-sm text-muted-foreground">
							С {formatDate(user.created_at)}
						</span>
					</span>
					{user.role === 'INVESTOR' && (
						<span className="flex gap-4 tabular text-sm text-muted-foreground">
							<span>
								{user.has_profile ? 'Профиль заполнен' : 'Без профиля'}
							</span>
							<span>анализов: {user.runs_count}</span>
							<span>портфелей: {user.portfolios_count}</span>
							<span className="hidden lg:inline">
								последний: {formatDateTime(user.last_run_at)}
							</span>
						</span>
					)}
				</li>
			))}
		</ul>
	)
}
