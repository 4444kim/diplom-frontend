import { SearchX } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { isApiError } from '@/shared/api/errors'
import { EmptyState } from '@/shared/components/elements/EmptyState'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import { PageHeader } from '@/shared/components/elements/PageHeader'
import { PageSkeleton } from '@/shared/components/elements/Skeletons'
import { formatDate } from '@/shared/finance/format'
import { Button } from '@/shared/components/ui/button'
import { isPendingStatus } from '../lib/status'
import { useRun } from '../queries/queries'
import { RunStatusBadge } from './elements/RunStatusBadge'
import { RunProgress } from './RunProgress'
import { isRejected, RunRejected } from './RunRejected'
import { RunResult } from './RunResult'

export function RunView({ runId }: { runId: string }) {
	const run = useRun(runId)

	if (run.isPending) return <PageSkeleton />
	if (run.isError)
		return isApiError(run.error) && run.error.status === 404 ? (
			<EmptyState
				icon={SearchX}
				title="Анализ не найден"
				description="Возможно, ссылка устарела."
				action={
					<Button asChild>
						<Link to="/analysis/history">К истории анализов</Link>
					</Button>
				}
			/>
		) : (
			<ErrorState
				error={run.error}
				onRetry={() => void run.refetch()}
			/>
		)

	const { status } = run.data
	return (
		<div className="flex flex-col gap-6">
			<PageHeader
				backTo={{ to: '/analysis' }}
				title={
					status === 'READY' ? 'Ваш инвестиционный сценарий' : 'Анализ портфеля'
				}
				description={`Расчёт от ${formatDate(run.data.created_at)}`}
				actions={!isPendingStatus(status) && <RunStatusBadge status={status} />}
			/>
			{isPendingStatus(status) ? (
				<RunProgress run={run.data} />
			) : status === 'READY' ? (
				<RunResult run={run.data} />
			) : isRejected(status) ? (
				<RunRejected
					run={run.data}
					status={status}
				/>
			) : null}
		</div>
	)
}
