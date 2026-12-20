import { useNavigate } from '@tanstack/react-router'
import { BellOff } from 'lucide-react'
import { useState } from 'react'
import type { AlertResponse } from '@/shared/api/contract'
import { EmptyState } from '@/shared/components/elements/EmptyState'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import { Segmented } from '@/shared/components/elements/Segmented'
import { ListSkeleton } from '@/shared/components/elements/Skeletons'
import { formatDateTime } from '@/shared/finance/format'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/components/ui/button'
import { categoryMeta } from '../lib/categories'
import { useMarkAllRead, useMarkRead } from '../queries/mutations'
import { useAlerts } from '../queries/queries'

const filters = [
	{ value: 'all', label: 'Все' },
	{ value: 'unread', label: 'Непрочитанные' },
] as const

export function AlertFeed() {
	const navigate = useNavigate()
	const [filter, setFilter] = useState<'all' | 'unread'>('all')
	const alerts = useAlerts(filter === 'unread')
	const markRead = useMarkRead()
	const markAll = useMarkAllRead()
	const items = alerts.data?.data ?? []

	const open = (alert: AlertResponse) => {
		if (!alert.read_at) markRead.mutate(alert.id)
		const target = alert.target
		if (!target) return
		if (target.type === 'analysis')
			void navigate({ to: '/analysis/$runId', params: { runId: target.id } })
		else if (target.type === 'portfolio')
			void navigate({
				to: '/portfolios/$portfolioId',
				params: { portfolioId: target.id },
			})
	}

	return (
		<div className="flex flex-col gap-4">
			<div className="flex items-center justify-between gap-3">
				<Segmented
					label="Фильтр событий"
					value={filter}
					options={filters}
					onChange={setFilter}
					className="sm:w-fit"
				/>
				<Button
					variant="ghost"
					size="sm"
					disabled={markAll.isPending || !items.some((item) => !item.read_at)}
					onClick={() => markAll.mutate()}
				>
					Прочитать все
				</Button>
			</div>
			{alerts.isPending ? (
				<ListSkeleton rows={5} />
			) : alerts.isError ? (
				<ErrorState
					error={alerts.error}
					onRetry={() => void alerts.refetch()}
				/>
			) : items.length === 0 ? (
				<EmptyState
					icon={BellOff}
					title={filter === 'unread' ? 'Всё прочитано' : 'Событий пока нет'}
					description="Здесь появятся результаты анализов и изменения портфелей."
				/>
			) : (
				<ul className="flex flex-col divide-y overflow-hidden rounded-lg border bg-card">
					{items.map((alert) => {
						const meta = categoryMeta[alert.category]
						return (
							<li key={alert.id}>
								<button
									type="button"
									onClick={() => open(alert)}
									className="flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted"
								>
									<span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
										<meta.icon className="size-4" />
									</span>
									<span className="flex min-w-0 flex-1 flex-col gap-0.5">
										<span className={cn(!alert.read_at && 'font-medium')}>
											{alert.title}
										</span>
										<span className="text-sm text-muted-foreground">
											{meta.label} · {formatDateTime(alert.created_at)}
										</span>
									</span>
									{!alert.read_at && (
										<span
											aria-label="Не прочитано"
											className="mt-2 size-2 shrink-0 rounded-full bg-primary"
										/>
									)}
								</button>
							</li>
						)
					})}
				</ul>
			)}
		</div>
	)
}
