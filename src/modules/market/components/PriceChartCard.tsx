import { useState } from 'react'
import { TimeSeriesChart } from '@/shared/charts/TimeSeriesChart'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import { Segmented } from '@/shared/components/elements/Segmented'
import { Change } from '@/shared/finance/Change'
import { formatUsd } from '@/shared/finance/format'
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from '@/shared/components/ui/card'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { pricePeriods, type PricePeriod } from '../lib/filters'
import { usePrices } from '../queries/queries'

const formatPrice = (value: number) => formatUsd(value, { fractionDigits: 0 })

export function PriceChartCard({ ticker }: { ticker: string }) {
	const [period, setPeriod] = useState<PricePeriod>('1Y')
	const prices = usePrices(ticker, period)
	const label = pricePeriods.find((item) => item.value === period)?.label

	return (
		<Card>
			<CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
				<div className="flex flex-col gap-0.5">
					<CardTitle>Цена, USD</CardTitle>
					{prices.data && (
						<span className="text-sm text-muted-foreground">
							За {label}: <Change percent={prices.data.change_pct} />
						</span>
					)}
				</div>
				<Segmented
					label="Период графика"
					value={period}
					options={pricePeriods}
					onChange={setPeriod}
				/>
			</CardHeader>
			<CardContent>
				{prices.isPending ? (
					<Skeleton className="h-56 w-full sm:h-64" />
				) : prices.isError ? (
					<ErrorState
						error={prices.error}
						onRetry={() => void prices.refetch()}
					/>
				) : (
					<TimeSeriesChart
						points={prices.data.points}
						formatValue={formatPrice}
						ariaLabel={`График цены ${ticker} за ${label}`}
					/>
				)}
			</CardContent>
		</Card>
	)
}
