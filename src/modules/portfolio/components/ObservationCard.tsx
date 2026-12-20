import { Eye } from 'lucide-react'
import { DescriptionList } from '@/shared/components/elements/DescriptionList'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import { ConfirmDialog } from '@/shared/components/elements/ConfirmDialog'
import { Change } from '@/shared/finance/Change'
import { formatDate, formatKzt, formatMonths } from '@/shared/finance/format'
import { useIdempotencyKey } from '@/shared/hooks/useIdempotencyKey'
import { Button } from '@/shared/components/ui/button'
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from '@/shared/components/ui/card'
import { Progress } from '@/shared/components/ui/progress'
import { Skeleton } from '@/shared/components/ui/skeleton'
import {
	useCompleteObservation,
	useStartObservation,
} from '../queries/mutations'
import { useObservation } from '../queries/queries'

export function ObservationCard({
	portfolioId,
	readOnly,
}: {
	portfolioId: string
	readOnly: boolean
}) {
	const observation = useObservation(portfolioId)
	const start = useStartObservation(portfolioId)
	const complete = useCompleteObservation(portfolioId)
	const idempotency = useIdempotencyKey()

	if (observation.isPending)
		return <Skeleton className="h-40 w-full rounded-lg" />
	if (observation.isError)
		return (
			<ErrorState
				error={observation.error}
				onRetry={() => void observation.refetch()}
			/>
		)

	const data = observation.data

	return (
		<Card>
			<CardHeader>
				<CardTitle className="flex items-center gap-2">
					<Eye
						aria-hidden
						className="size-4 text-primary"
					/>
					Виртуальное наблюдение
				</CardTitle>
				<CardDescription>
					{data.status === 'NOT_STARTED'
						? 'Зафиксируйте стартовую стоимость и следите, как портфель ведёт себя на реальных котировках.'
						: data.status === 'ACTIVE'
							? `Идёт с ${formatDate(data.started_on)} до ${formatDate(data.horizon_end)}.`
							: `Завершено ${formatDate(data.completed_on)}.`}
				</CardDescription>
			</CardHeader>
			{data.status !== 'NOT_STARTED' && (
				<CardContent className="flex flex-col gap-4">
					{data.status === 'ACTIVE' && (
						<Progress
							value={data.progress_pct ?? 0}
							aria-label={`Прошло ${Math.round(data.progress_pct ?? 0)}% срока`}
						/>
					)}
					<DescriptionList
						items={[
							{
								label: 'Срок',
								value: data.horizon_months
									? formatMonths(data.horizon_months)
									: '—',
							},
							{
								label: 'Стартовая стоимость',
								value: formatKzt(data.start_value_kzt),
							},
							{
								label: data.status === 'ACTIVE' ? 'Сейчас' : 'Итог',
								value: formatKzt(data.value_kzt),
							},
							{
								label: 'Изменение',
								value: <Change percent={data.return_pct} />,
							},
						]}
					/>
				</CardContent>
			)}
			{!readOnly && data.status !== 'COMPLETED' && (
				<CardFooter>
					{data.status === 'NOT_STARTED' ? (
						<Button
							disabled={start.isPending}
							onClick={() =>
								start.mutate(
									{ idempotencyKey: idempotency.key },
									{ onSuccess: idempotency.renew },
								)
							}
						>
							Начать наблюдение
						</Button>
					) : (
						<ConfirmDialog
							trigger={<Button variant="outline">Завершить досрочно</Button>}
							title="Завершить наблюдение?"
							description="Итог зафиксируется по сегодняшним ценам. Возобновить наблюдение будет нельзя."
							confirmLabel="Завершить"
							pending={complete.isPending}
							onConfirm={() =>
								complete.mutate(idempotency.key, {
									onSuccess: idempotency.renew,
								})
							}
						/>
					)}
				</CardFooter>
			)}
		</Card>
	)
}
