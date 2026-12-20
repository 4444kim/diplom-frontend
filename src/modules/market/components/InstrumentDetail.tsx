import { SearchX } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { isApiError } from '@/shared/api/errors'
import { EmptyState } from '@/shared/components/elements/EmptyState'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import { InstrumentAvatar } from '@/shared/components/elements/InstrumentAvatar'
import { PageHeader } from '@/shared/components/elements/PageHeader'
import { PageSkeleton } from '@/shared/components/elements/Skeletons'
import { Change } from '@/shared/finance/Change'
import { DataStamp } from '@/shared/finance/DataStamp'
import { Money } from '@/shared/finance/Money'
import { Button } from '@/shared/components/ui/button'
import { typeLabels } from '../lib/filters'
import { useInstrument } from '../queries/queries'
import { WatchlistButton } from './elements/WatchlistButton'
import { AssessmentCard } from './AssessmentCard'
import { PriceChartCard } from './PriceChartCard'
import { RiskStatsCard } from './RiskStatsCard'

export function InstrumentDetail({ ticker }: { ticker: string }) {
	const instrument = useInstrument(ticker)

	if (instrument.isPending) return <PageSkeleton />
	if (instrument.isError)
		return isApiError(instrument.error) && instrument.error.status === 404 ? (
			<EmptyState
				icon={SearchX}
				title={`Инструмент ${ticker} не найден`}
				description="Возможно, его нет в доступном списке акций и ETF США."
				action={
					<Button asChild>
						<Link to="/market">К списку инструментов</Link>
					</Button>
				}
			/>
		) : (
			<ErrorState
				error={instrument.error}
				onRetry={() => void instrument.refetch()}
			/>
		)

	const data = instrument.data
	const meta = [typeLabels[data.type], data.exchange, data.sector]
		.filter(Boolean)
		.join(' · ')

	return (
		<div className="flex flex-col gap-6">
			<PageHeader
				backTo={{ to: '/market' }}
				title={
					<span className="flex items-center gap-3">
						<InstrumentAvatar
							ticker={data.ticker}
							className="size-11"
						/>
						<span className="flex min-w-0 flex-col">
							<span className="truncate">{data.name}</span>
							<span className="text-sm font-normal text-muted-foreground">
								{data.ticker} · {meta}
							</span>
						</span>
					</span>
				}
			/>
			<div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
				<div className="flex flex-col gap-1">
					<Money
						value={data.last_price_usd}
						currency="USD"
						className="text-display font-semibold"
					/>
					<span className="text-sm text-muted-foreground">
						<Change percent={data.change_1d_pct} /> за день
					</span>
					<DataStamp
						asOf={data.as_of}
						label="Цена закрытия на"
						isTest={data.is_test}
					/>
				</div>
				<div className="flex gap-2">
					<WatchlistButton
						ticker={data.ticker}
						inWatchlist={data.in_watchlist}
						withLabel
					/>
					<Button asChild>
						<Link
							to="/analysis"
							search={{ include: data.ticker }}
						>
							Оценить в сценарии
						</Link>
					</Button>
				</div>
			</div>
			<PriceChartCard ticker={data.ticker} />
			<div className="grid gap-6 lg:grid-cols-2">
				<RiskStatsCard stats={data.stats} />
				<AssessmentCard
					ticker={data.ticker}
					available={data.stats.enough_history}
				/>
			</div>
		</div>
	)
}
