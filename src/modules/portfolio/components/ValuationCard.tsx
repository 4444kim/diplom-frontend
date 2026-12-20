import { useState } from 'react'
import { TimeSeriesChart } from '@/shared/charts/TimeSeriesChart'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import { Segmented } from '@/shared/components/elements/Segmented'
import { formatKzt } from '@/shared/finance/format'
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/shared/components/ui/card'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { valuationPeriods, type ValuationPeriod } from '../lib/periods'
import { useValuations } from '../queries/queries'

const formatAxis = (value: number) =>
	formatKzt(value, { compact: true, fractionDigits: 2 })

export function ValuationCard({ portfolioId }: { portfolioId: string }) {
	const [period, setPeriod] = useState<ValuationPeriod>('3M')
	const valuations = useValuations(portfolioId, period)
	const markers = (valuations.data?.version_dates ?? []).map((date) => ({
		date,
		label: 'Новая версия',
	}))

	return (
		<Card>
			<CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
				<div className="flex flex-col gap-0.5">
					<CardTitle>Стоимость, ₸</CardTitle>
					<CardDescription>
						По фактическим ценам. Пунктир — смена версии.
					</CardDescription>
				</div>
				<Segmented
					label="Период"
					value={period}
					options={valuationPeriods}
					onChange={setPeriod}
				/>
			</CardHeader>
			<CardContent>
				{valuations.isPending ? (
					<Skeleton className="h-56 w-full sm:h-64" />
				) : valuations.isError ? (
					<ErrorState
						error={valuations.error}
						onRetry={() => void valuations.refetch()}
					/>
				) : (
					<TimeSeriesChart
						points={valuations.data.points}
						markers={markers}
						formatValue={formatAxis}
						ariaLabel="График стоимости портфеля"
					/>
				)}
			</CardContent>
		</Card>
	)
}
