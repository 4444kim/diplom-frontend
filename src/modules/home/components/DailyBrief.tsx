import { Link } from '@tanstack/react-router'
import { CalendarOff } from 'lucide-react'
import { useEffect } from 'react'
import { DescriptionList } from '@/shared/components/elements/DescriptionList'
import { EmptyState } from '@/shared/components/elements/EmptyState'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import { PageSkeleton } from '@/shared/components/elements/Skeletons'
import { Change } from '@/shared/finance/Change'
import { DataStamp } from '@/shared/finance/DataStamp'
import { Money } from '@/shared/finance/Money'
import {
	formatDate,
	formatKzt,
	formatLoss,
	formatPercent,
} from '@/shared/finance/format'
import {
	Alert,
	AlertDescription,
	AlertTitle,
} from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from '@/shared/components/ui/card'
import { limitStatusMeta } from '@/modules/portfolio'
import { markBriefSeen } from '../lib/briefSeen'
import { useDailyBrief } from '../queries/queries'

const riskAlert = {
	WITHIN: 'positive',
	NEAR: 'warning',
	ABOVE: 'negative',
	UNKNOWN: 'neutral',
} as const

export function DailyBrief() {
	const brief = useDailyBrief()
	const key = brief.data?.brief_key ?? null

	useEffect(() => markBriefSeen(key), [key])

	if (brief.isPending) return <PageSkeleton />
	if (brief.isError)
		return (
			<ErrorState
				error={brief.error}
				onRetry={() => void brief.refetch()}
			/>
		)

	const data = brief.data
	if (!data.available || !data.portfolio_id)
		return (
			<EmptyState
				icon={CalendarOff}
				title={
					data.reason === 'NO_PORTFOLIO'
						? 'Сводка появится после сохранения портфеля'
						: 'Пока нечего сравнивать'
				}
				description={
					data.reason === 'NO_PORTFOLIO'
						? 'Сохраните результат анализа как виртуальный портфель, и здесь каждый день будут изменения.'
						: 'Портфель создан сегодня. Сводка будет после следующего торгового дня.'
				}
				action={
					<Button asChild>
						<Link to="/">На главную</Link>
					</Button>
				}
			/>
		)

	const risk = data.risk

	return (
		<div className="flex flex-col gap-6">
			<p className="text-sm text-muted-foreground">
				{data.portfolio_name} · {formatDate(data.from)} — {formatDate(data.to)}
			</p>
			{risk && risk.limit_status !== 'WITHIN' && (
				<Alert variant={riskAlert[risk.limit_status]}>
					<AlertTitle>{limitStatusMeta[risk.limit_status].label}</AlertTitle>
					<AlertDescription>
						Просадка за год {formatLoss(risk.max_drawdown_1y_pct)} при лимите{' '}
						{formatPercent(risk.max_loss_pct, { fractionDigits: 0 })}.
					</AlertDescription>
				</Alert>
			)}
			<Card>
				<CardHeader>
					<CardTitle>Стоимость портфеля</CardTitle>
				</CardHeader>
				<CardContent className="flex flex-col gap-4">
					<div className="flex flex-col gap-1">
						<Money
							value={data.value_kzt}
							className="text-display font-semibold"
						/>
						<Change
							amountKzt={data.change_kzt}
							percent={data.change_pct}
						/>
					</div>
					<DescriptionList
						items={[
							{
								label: 'Изменение цен в USD',
								value: formatKzt(data.price_effect_kzt, { signed: true }),
							},
							{
								label: 'Курс USD/KZT',
								value: formatKzt(data.fx_effect_kzt, { signed: true }),
							},
						]}
					/>
				</CardContent>
			</Card>
			{data.movers.length > 0 && (
				<Card>
					<CardHeader>
						<CardTitle>Заметнее всего изменились</CardTitle>
					</CardHeader>
					<CardContent>
						<ul className="flex flex-col divide-y">
							{data.movers.map((mover) => (
								<li
									key={mover.ticker}
									className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
								>
									<span className="flex min-w-0 flex-col">
										<span className="font-medium">{mover.ticker}</span>
										<span className="truncate text-sm text-muted-foreground">
											{mover.name}
										</span>
									</span>
									<Change
										percent={mover.change_pct}
										amountKzt={mover.change_kzt}
										className="text-sm"
									/>
								</li>
							))}
						</ul>
					</CardContent>
				</Card>
			)}
			<div className="flex flex-col gap-3 sm:flex-row">
				<Button
					asChild
					size="lg"
				>
					<Link
						to="/analysis"
						search={{ portfolio: data.portfolio_id }}
					>
						Пересмотреть портфель
					</Link>
				</Button>
				<Button
					asChild
					variant="outline"
					size="lg"
				>
					<Link to="/">Пропустить</Link>
				</Button>
			</div>
			<p className="text-xs text-muted-foreground">
				Пересмотр подготовит новый анализ. Портфель не изменится, пока вы сами
				не сохраните новую версию.
			</p>
			<DataStamp
				asOf={data.data.data_as_of}
				label="Данные на"
				isTest={data.data.is_test}
			/>
		</div>
	)
}
