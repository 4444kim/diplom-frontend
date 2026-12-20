import { History } from 'lucide-react'
import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { EmptyState } from '@/shared/components/elements/EmptyState'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import { Segmented } from '@/shared/components/elements/Segmented'
import { ListSkeleton } from '@/shared/components/elements/Skeletons'
import { Button } from '@/shared/components/ui/button'
import { runFilters, type RunFilter } from '../lib/status'
import { useRuns } from '../queries/queries'
import { RunSummaryRow } from './elements/RunSummaryRow'

export function RunHistory() {
	const [filter, setFilter] = useState<RunFilter>('ALL')
	const runs = useRuns(filter)
	const items = runs.data?.data ?? []

	return (
		<div className="flex flex-col gap-4">
			<Segmented
				label="Статус анализа"
				value={filter}
				options={runFilters}
				onChange={setFilter}
			/>
			{runs.isPending ? (
				<ListSkeleton rows={4} />
			) : runs.isError ? (
				<ErrorState
					error={runs.error}
					onRetry={() => void runs.refetch()}
				/>
			) : items.length === 0 ? (
				<EmptyState
					icon={History}
					title={
						filter === 'ALL'
							? 'Анализов пока нет'
							: 'Нет анализов с таким статусом'
					}
					description="Каждый расчёт сохраняется здесь вместе с параметрами на момент запуска."
					action={
						<Button asChild>
							<Link to="/analysis">Провести анализ</Link>
						</Button>
					}
				/>
			) : (
				<ul className="flex flex-col divide-y overflow-hidden rounded-lg border bg-card">
					{items.map((run) => (
						<RunSummaryRow
							key={run.id}
							run={run}
						/>
					))}
				</ul>
			)}
		</div>
	)
}
