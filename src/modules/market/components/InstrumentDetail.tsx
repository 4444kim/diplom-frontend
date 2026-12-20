import { SearchX } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import type { InstrumentDetailResponse } from '@/shared/api/contract'
import { isApiError } from '@/shared/api/errors'
import { DescriptionList } from '@/shared/components/elements/DescriptionList'
import { EmptyState } from '@/shared/components/elements/EmptyState'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import { InstrumentAvatar } from '@/shared/components/elements/InstrumentAvatar'
import { PageHeader } from '@/shared/components/elements/PageHeader'
import { PageSkeleton } from '@/shared/components/elements/Skeletons'
import { Change } from '@/shared/finance/Change'
import { DataStamp } from '@/shared/finance/DataStamp'
import { Money } from '@/shared/finance/Money'
import {
	formatDate,
	formatLoss,
	formatNumber,
	formatPercent,
	formatUsd,
	toNumber,
} from '@/shared/finance/format'
import { Button } from '@/shared/components/ui/button'
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from '@/shared/components/ui/card'
import {
	Tabs,
	TabsContent,
	TabsList,
	TabsTrigger,
} from '@/shared/components/ui/tabs'
import { typeLabels } from '../lib/filters'
import { useInstrument } from '../queries/queries'
import type { InstrumentTab } from '../search'
import { WatchlistButton } from './elements/WatchlistButton'
import { AssessmentCard } from './AssessmentCard'
import { PriceChartCard } from './PriceChartCard'
import { RiskStatsCard } from './RiskStatsCard'

const tabLabels: Record<InstrumentTab, string> = {
	price: 'Цена',
	risk: 'Риск',
	model: 'Модель',
	metrics: 'Показатели',
}

const providerLabels: Record<string, string> = {
	ALPACA: 'Alpaca Market Data',
	NBRK: 'Национальный банк РК',
	TEST: 'Тестовый набор',
}

export function InstrumentDetail({
	ticker,
	portfolioAction,
}: {
	ticker: string
	/** Действие с существующими портфелями; передаётся со страницы, чтобы модули не зависели друг от друга. */
	portfolioAction?: ReactNode
}) {
	const instrument = useInstrument(ticker)
	const search = useSearch({ from: '/_app/market/$ticker' })
	const navigate = useNavigate({ from: '/market/$ticker' })
	const tab = search.tab ?? 'price'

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
	const update = (next: Partial<typeof search>) =>
		void navigate({
			search: (previous) => ({ ...previous, ...next }),
			replace: true,
			resetScroll: false,
		})

	return (
		<div className="flex flex-col gap-5">
			<PageHeader
				backTo={{ to: '/market' }}
				title={
					<span className="flex items-center gap-3">
						<InstrumentAvatar
							ticker={data.ticker}
							className="size-10"
						/>
						<span className="flex min-w-0 flex-col">
							<span className="flex items-baseline gap-2">
								{data.ticker}
								<span className="truncate text-sm font-normal text-muted-foreground">
									{data.name}
								</span>
							</span>
							<span className="flex flex-wrap gap-1.5 pt-1 text-xs font-normal">
								{[typeLabels[data.type], data.exchange, data.sector]
									.filter(Boolean)
									.map((item) => (
										<span
											key={item}
											className="rounded-sm border px-1.5 py-0.5 text-muted-foreground"
										>
											{item}
										</span>
									))}
							</span>
						</span>
					</span>
				}
			/>

			<div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
				<div className="flex min-w-0 flex-col gap-5">
					<div className="flex flex-col gap-1">
						<div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
							<Money
								value={data.last_price_usd}
								currency="USD"
								className="text-figure font-semibold"
							/>
							<span className="text-sm">
								<Change percent={data.change_1d_pct} />{' '}
								<span className="text-muted-foreground">за день</span>
							</span>
						</div>
						<DataStamp
							asOf={data.as_of}
							label="Цена закрытия на"
							isTest={data.is_test}
						/>
					</div>

					<Tabs
						value={tab}
						onValueChange={(value) => update({ tab: value as InstrumentTab })}
					>
						<TabsList
							variant="line"
							className="h-auto w-full justify-start gap-4 overflow-x-auto border-b pb-1"
						>
							{(Object.keys(tabLabels) as InstrumentTab[]).map((key) => (
								<TabsTrigger
									key={key}
									value={key}
									className="h-10 flex-none px-1"
								>
									{tabLabels[key]}
								</TabsTrigger>
							))}
						</TabsList>
						<TabsContent
							value="price"
							className="pt-3"
						>
							<PriceChartCard
								ticker={data.ticker}
								period={search.period ?? '1Y'}
								style={search.chart ?? 'line'}
								onPeriodChange={(period) => update({ period })}
								onStyleChange={(chart) => update({ chart })}
							/>
						</TabsContent>
						<TabsContent
							value="risk"
							className="pt-3"
						>
							<RiskStatsCard
								ticker={data.ticker}
								stats={data.stats}
							/>
						</TabsContent>
						<TabsContent
							value="model"
							className="pt-3"
						>
							<AssessmentCard
								ticker={data.ticker}
								available={data.stats.enough_history}
							/>
						</TabsContent>
						<TabsContent
							value="metrics"
							className="pt-3"
						>
							<MetricsCard data={data} />
						</TabsContent>
					</Tabs>
				</div>

				<DecisionPanel
					data={data}
					portfolioAction={portfolioAction}
				/>
			</div>
		</div>
	)
}

/** Правая колонка: что можно сделать с активом и где он в своём годовом диапазоне. */
function DecisionPanel({
	data,
	portfolioAction,
}: {
	data: InstrumentDetailResponse
	portfolioAction?: ReactNode
}) {
	const low = toNumber(data.stats.low_52w_usd)
	const high = toNumber(data.stats.high_52w_usd)
	const last = toNumber(data.last_price_usd)
	const position =
		low !== null && high !== null && last !== null && high > low
			? Math.min(100, Math.max(0, ((last - low) / (high - low)) * 100))
			: null

	return (
		<aside className="flex flex-col gap-4 lg:sticky lg:top-6 lg:self-start">
			<Card>
				<CardHeader>
					<CardTitle>Действия с активом</CardTitle>
				</CardHeader>
				<CardContent className="flex flex-col gap-2">
					<Button asChild>
						<Link
							to="/analysis"
							search={{ include: data.ticker }}
						>
							Подобрать портфель с {data.ticker}
						</Link>
					</Button>
					{portfolioAction}
					<WatchlistButton
						ticker={data.ticker}
						inWatchlist={data.in_watchlist}
						withLabel
					/>
					<p className="pt-1 text-xs text-muted-foreground">
						Анализ учтёт ваш профиль риска и покажет, подходит ли актив. Покупки
						не совершаются.
					</p>
				</CardContent>
			</Card>
			{position !== null && (
				<Card>
					<CardHeader>
						<CardTitle>Диапазон 52 недель</CardTitle>
					</CardHeader>
					<CardContent className="flex flex-col gap-2">
						<div
							className="relative h-1.5 rounded-full bg-muted"
							role="img"
							aria-label={`Текущая цена на ${Math.round(position)} % пути от минимума к максимуму за год`}
						>
							<span
								className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-primary"
								style={{ left: `${position}%` }}
							/>
						</div>
						<div className="flex justify-between tabular text-xs text-muted-foreground">
							<span>{formatUsd(low, { fractionDigits: 2 })}</span>
							<span>{formatUsd(high, { fractionDigits: 2 })}</span>
						</div>
					</CardContent>
				</Card>
			)}
		</aside>
	)
}

function MetricsCard({ data }: { data: InstrumentDetailResponse }) {
	const stats = data.stats
	return (
		<Card>
			<CardHeader>
				<CardTitle>Показатели</CardTitle>
			</CardHeader>
			<CardContent>
				<DescriptionList
					items={[
						{ label: 'Последняя цена', value: formatUsd(data.last_price_usd) },
						{
							label: 'Изменение за день',
							value: formatPercent(data.change_1d_pct, { signed: true }),
						},
						{
							label: 'Доходность за год',
							value: formatPercent(stats.return_1y_pct, { signed: true }),
							hint: 'фактическая, по ценам закрытия',
						},
						{
							label: 'Волатильность',
							value: formatPercent(stats.volatility_1y_pct),
						},
						{
							label: 'Наибольшая просадка',
							value: formatLoss(stats.max_drawdown_1y_pct),
						},
						{ label: 'Минимум 52 недель', value: formatUsd(stats.low_52w_usd) },
						{
							label: 'Максимум 52 недель',
							value: formatUsd(stats.high_52w_usd),
						},
						{
							label: 'Торговых дней в истории',
							value: formatNumber(stats.bars_count, 0),
						},
						{ label: 'История с', value: formatDate(stats.history_from) },
						{ label: 'Валюта котировки', value: data.currency },
						{ label: 'Биржа', value: data.exchange },
						{
							label: 'Источник цен',
							value: data.provider
								? (providerLabels[data.provider] ?? data.provider)
								: '—',
						},
					]}
				/>
			</CardContent>
		</Card>
	)
}
