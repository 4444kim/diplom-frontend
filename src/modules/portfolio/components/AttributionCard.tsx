import { useState } from 'react'
import { DescriptionList } from '@/shared/components/elements/DescriptionList'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import { Segmented } from '@/shared/components/elements/Segmented'
import { Change } from '@/shared/finance/Change'
import { formatDate, formatKzt, formatNumber } from '@/shared/finance/format'
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/shared/components/ui/card'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { attributionPeriods, type AttributionPeriod } from '../lib/periods'
import { useAttribution } from '../queries/queries'

export function AttributionCard({ portfolioId }: { portfolioId: string }) {
	const [period, setPeriod] = useState<AttributionPeriod>('1M')
	const attribution = useAttribution(portfolioId, period)
	const data = attribution.data

	return (
		<Card>
			<CardHeader className="flex flex-col gap-3">
				<div className="flex flex-col gap-0.5">
					<CardTitle>Из чего сложился результат</CardTitle>
					<CardDescription>
						{data
							? `${formatDate(data.from)} — ${formatDate(data.to)}`
							: 'Изменение цен и курса отдельно'}
					</CardDescription>
				</div>
				<Segmented
					label="Период"
					value={period}
					options={attributionPeriods}
					onChange={setPeriod}
				/>
			</CardHeader>
			<CardContent>
				{attribution.isPending ? (
					<Skeleton className="h-40 w-full" />
				) : attribution.isError ? (
					<ErrorState
						error={attribution.error}
						onRetry={() => void attribution.refetch()}
					/>
				) : (
					<div className="flex flex-col gap-4">
						<div className="flex items-baseline justify-between gap-3">
							<span className="text-sm text-muted-foreground">Итого</span>
							<Change
								amountKzt={attribution.data.change_kzt}
								percent={attribution.data.change_pct}
								className="text-lg"
							/>
						</div>
						<DescriptionList
							items={[
								{
									label: 'Цены акций и ETF в USD',
									value: formatKzt(attribution.data.price_effect_kzt, {
										signed: true,
									}),
								},
								{
									label: 'Курс USD/KZT',
									value: formatKzt(attribution.data.fx_effect_kzt, {
										signed: true,
									}),
									hint: `${formatNumber(attribution.data.usd_kzt_start)} → ${formatNumber(attribution.data.usd_kzt_end)}`,
								},
								{ label: 'Комиссии и налоги', value: 'не учитываются' },
							]}
						/>
					</div>
				)}
			</CardContent>
		</Card>
	)
}
