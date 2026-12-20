import { useMemo } from 'react'
import type { InstrumentStatsResponse } from '@/shared/api/contract'
import { FinanceChart } from '@/shared/charts/FinanceChart'
import { StatGrid, StatTile } from '@/shared/components/elements/StatTile'
import { MetricHint } from '@/shared/finance/MetricHint'
import {
	formatDate,
	formatLoss,
	formatPercent,
	formatUsd,
} from '@/shared/finance/format'
import {
	Alert,
	AlertDescription,
	AlertTitle,
} from '@/shared/components/ui/alert'
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/shared/components/ui/card'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { drawdownSeries } from '../lib/drawdown'
import { usePrices } from '../queries/queries'

const formatDrawdown = (value: number) =>
	formatPercent(value, { fractionDigits: 1 })

export function RiskStatsCard({
	ticker,
	stats,
}: {
	ticker: string
	stats: InstrumentStatsResponse
}) {
	const prices = usePrices(ticker, '1Y')
	const points = prices.data?.points
	const series = useMemo(
		() =>
			points
				? [
						{
							id: 'drawdown',
							label: 'Отклонение от максимума',
							kind: 'fact' as const,
							points: drawdownSeries(points),
						},
					]
				: [],
		[points],
	)

	return (
		<div className="flex flex-col gap-4">
			<Card>
				<CardHeader>
					<CardTitle>Риск по истории</CardTitle>
					<CardDescription>
						Расчёт по {stats.bars_count} торговым дням с{' '}
						{formatDate(stats.history_from)} Прошлые колебания не ограничивают
						будущие.
					</CardDescription>
				</CardHeader>
				<CardContent className="flex flex-col gap-4">
					{!stats.enough_history && (
						<Alert variant="warning">
							<AlertTitle>Короткая история котировок</AlertTitle>
							<AlertDescription>
								Нужен хотя бы год торгов. Показатели ниже неполные, а модель не
								оценивает этот инструмент.
							</AlertDescription>
						</Alert>
					)}
					<StatGrid>
						<StatTile
							label={
								<MetricHint term="volatility">Волатильность</MetricHint>
							}
							value={formatPercent(stats.volatility_1y_pct)}
							hint="годовая, по дневным ценам"
						/>
						<StatTile
							label={
								<MetricHint term="drawdown">Наибольшая просадка</MetricHint>
							}
							value={formatLoss(stats.max_drawdown_1y_pct)}
							hint="за год, от пика"
						/>
						<StatTile
							label="Доходность за год"
							value={formatPercent(stats.return_1y_pct, { signed: true })}
							hint="фактическая"
						/>
						<StatTile
							label="Диапазон 52 недель"
							value={`${formatUsd(stats.low_52w_usd, { fractionDigits: 0 })} – ${formatUsd(stats.high_52w_usd, { fractionDigits: 0 })}`}
						/>
					</StatGrid>
				</CardContent>
			</Card>
			<Card>
				<CardHeader>
					<CardTitle>Просадка за год</CardTitle>
					<CardDescription>
						Насколько цена закрытия была ниже своего предыдущего максимума. 0 % —
						цена на максимуме.
					</CardDescription>
				</CardHeader>
				<CardContent>
					{prices.isPending ? (
						<Skeleton className="h-64 w-full" />
					) : (
						<FinanceChart
							series={series}
							formatValue={formatDrawdown}
							ariaLabel={`Просадка ${ticker} за год`}
						/>
					)}
				</CardContent>
			</Card>
		</div>
	)
}
