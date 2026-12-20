import { isApiError } from '@/shared/api/errors'
import { DescriptionList } from '@/shared/components/elements/DescriptionList'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import { CardSkeleton } from '@/shared/components/elements/Skeletons'
import { Change } from '@/shared/finance/Change'
import { DataStamp } from '@/shared/finance/DataStamp'
import {
	formatDate,
	formatPercent,
	formatRange,
	formatShare,
} from '@/shared/finance/format'
import { Badge } from '@/shared/components/ui/badge'
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/shared/components/ui/card'
import { Progress } from '@/shared/components/ui/progress'
import { useOutcome } from '../queries/queries'

export function RunOutcome({ runId }: { runId: string }) {
	const outcome = useOutcome(runId)

	if (outcome.isPending) return <CardSkeleton lines={5} />
	if (outcome.isError)
		return isApiError(outcome.error) && outcome.error.status === 409 ? null : (
			<ErrorState
				error={outcome.error}
				onRetry={() => void outcome.refetch()}
			/>
		)

	const data = outcome.data
	const evaluated = data.status === 'EVALUATED'

	return (
		<Card>
			<CardHeader>
				<CardTitle className="flex flex-wrap items-center gap-2">
					Прогноз и факт
					{evaluated ? (
						<Badge variant={data.within_range ? 'positive' : 'warning'}>
							{data.within_range ? 'В пределах прогноза' : 'Вне прогноза'}
						</Badge>
					) : (
						<Badge variant="info">Срок ещё идёт</Badge>
					)}
				</CardTitle>
				<CardDescription>
					{evaluated
						? `Сравнение на ${formatDate(data.evaluated_on)} по фактическим ценам. Один период не доказывает и не опровергает модель.`
						: `Итог будет ${formatDate(data.horizon_end)}. Пока показываем промежуточную динамику.`}
				</CardDescription>
			</CardHeader>
			<CardContent className="flex flex-col gap-5">
				{!evaluated && (
					<Progress
						value={data.progress_pct}
						aria-label={`Прошло ${Math.round(data.progress_pct)}% срока`}
					/>
				)}
				<DescriptionList
					items={[
						{
							label: 'Прогноз на срок',
							value: data.predicted_return_pct
								? formatRange(
										data.predicted_return_pct.low,
										data.predicted_return_pct.high,
									)
								: '—',
						},
						{
							label: evaluated
								? 'Фактическая доходность'
								: 'Доходность на сегодня',
							value: evaluated
								? formatPercent(data.observed_return_pct, { signed: true })
								: 'ожидается',
						},
					]}
				/>
				<ul className="flex flex-col divide-y text-sm">
					{data.positions.map((position) => (
						<li
							key={position.ticker}
							className="flex items-center justify-between gap-3 py-2"
						>
							<span className="font-medium">{position.ticker}</span>
							<span className="tabular text-muted-foreground">
								{formatShare(position.weight)}
							</span>
							<Change
								percent={position.return_pct}
								hideIcon
							/>
						</li>
					))}
				</ul>
				<DataStamp
					asOf={data.as_of}
					label="Начало срока"
					isTest={data.is_test}
				/>
			</CardContent>
		</Card>
	)
}
