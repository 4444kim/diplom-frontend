import { useMemo } from 'react'
import { weeklyCandles } from '@/shared/charts/candles'
import { FinanceChart } from '@/shared/charts/FinanceChart'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import { Segmented } from '@/shared/components/elements/Segmented'
import { Change } from '@/shared/finance/Change'
import { formatUsd } from '@/shared/finance/format'
import { Card, CardContent, CardHeader } from '@/shared/components/ui/card'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { pricePeriods, type PricePeriod } from '../lib/filters'
import { usePrices } from '../queries/queries'

export type ChartStyle = 'line' | 'candles'

const chartStyles: { value: ChartStyle; label: string }[] = [
	{ value: 'line', label: 'Линия' },
	{ value: 'candles', label: 'Свечи' },
]

const formatPrice = (value: number) => formatUsd(value, { fractionDigits: 2 })
const formatAxis = (value: number) => formatUsd(value, { fractionDigits: 0 })

interface PriceChartCardProps {
	ticker: string
	period: PricePeriod
	style: ChartStyle
	onPeriodChange: (period: PricePeriod) => void
	onStyleChange: (style: ChartStyle) => void
}

export function PriceChartCard({
	ticker,
	period,
	style,
	onPeriodChange,
	onStyleChange,
}: PriceChartCardProps) {
	const prices = usePrices(ticker, period)
	const label = pricePeriods.find((item) => item.value === period)?.label
	const points = prices.data?.points
	const series = useMemo(
		() =>
			style === 'candles'
				? []
				: [
						{
							id: 'close',
							label: 'Закрытие',
							kind: 'fact' as const,
							points: points ?? [],
						},
					],
		[style, points],
	)
	const candles = useMemo(
		() => (style === 'candles' && points ? weeklyCandles(points) : undefined),
		[style, points],
	)

	return (
		<Card>
			<CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
				<div className="flex flex-col gap-0.5">
					<h2 className="text-base font-semibold">Цена, USD</h2>
					{prices.data && (
						<span className="text-sm text-muted-foreground">
							Изменение за {label}: <Change percent={prices.data.change_pct} />
						</span>
					)}
				</div>
				<div className="flex flex-wrap gap-2">
					<Segmented
						label="Вид графика"
						value={style}
						options={chartStyles}
						onChange={onStyleChange}
					/>
					<Segmented
						label="Период графика"
						value={period}
						options={pricePeriods}
						onChange={onPeriodChange}
					/>
				</div>
			</CardHeader>
			<div className="px-4 sm:px-5">
				{prices.isPending ? (
					<Skeleton className="h-72 w-full" />
				) : prices.isError ? (
					<ErrorState
						error={prices.error}
						onRetry={() => void prices.refetch()}
					/>
				) : (
					<div
						className="transition-opacity duration-(--duration-base) data-[stale=true]:opacity-60"
						data-stale={prices.isPlaceholderData}
					>
						<FinanceChart
							series={series}
							candles={candles}
							formatValue={formatPrice}
							formatAxis={formatAxis}
							ariaLabel={`График цены ${ticker} за ${label}`}
						/>
					</div>
				)}
			</div>
			<CardContent>
				{style === 'candles' && (
					<p className="text-xs text-muted-foreground">
						Свеча — одна неделя, собранная из дневных цен закрытия: открытие и
						закрытие — первая и последняя цена недели, тени — крайние цены
						закрытия. Внутридневных цен в данных нет.
					</p>
				)}
			</CardContent>
		</Card>
	)
}
