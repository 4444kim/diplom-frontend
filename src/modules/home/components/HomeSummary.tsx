import { Link, type LinkOptions } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { useMemo, type ReactNode } from 'react'
import type {
	HomeResponse,
	PortfolioSummaryResponse,
} from '@/shared/api/contract'
import { FinanceChart } from '@/shared/charts/FinanceChart'
import { Change } from '@/shared/finance/Change'
import { DataStamp } from '@/shared/finance/DataStamp'
import { MetricHint } from '@/shared/finance/MetricHint'
import { Money } from '@/shared/finance/Money'
import {
	formatDate,
	formatKzt,
	formatLoss,
	formatPercent,
} from '@/shared/finance/format'
import { Badge } from '@/shared/components/ui/badge'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { RunStatusBadge } from '@/modules/analysis'
import {
	limitStatusMeta,
	usePortfolioRisk,
	useValuations,
} from '@/modules/portfolio'

const formatAxis = (value: number) =>
	formatKzt(value, { compact: true, fractionDigits: 2 })

/**
 * Верх главной: сколько стоят все виртуальные портфели, как изменились,
 * и четыре показателя, каждый из которых открывает свой раздел.
 */
export function HomeSummary({ home }: { home: HomeResponse }) {
	const { totals, portfolio } = home
	return (
		<section
			aria-labelledby="home-summary-title"
			className="overflow-hidden rounded-lg border bg-card"
		>
			<div className="grid gap-5 p-4 sm:p-5 lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] lg:gap-8">
				<div className="flex flex-col gap-3">
					<h2
						id="home-summary-title"
						className="text-sm font-normal text-muted-foreground"
					>
						{totals.portfolios_count > 1
							? `Стоимость ${totals.portfolios_count} виртуальных портфелей`
							: 'Стоимость виртуального портфеля'}
					</h2>
					<Money
						value={totals.value_kzt}
						className="text-figure font-semibold"
					/>
					<dl className="flex flex-col gap-1.5 text-sm">
						<div className="flex items-baseline justify-between gap-3">
							<dt className="text-muted-foreground">За день</dt>
							<dd>
								<Change
									percent={totals.day_change_pct}
									amountKzt={totals.day_change_kzt}
								/>
							</dd>
						</div>
						<div className="flex items-baseline justify-between gap-3">
							<dt className="text-muted-foreground">С момента создания</dt>
							<dd>
								<Change
									percent={totals.pnl_pct}
									amountKzt={totals.pnl_kzt}
								/>
							</dd>
						</div>
						<div className="flex items-baseline justify-between gap-3">
							<dt className="text-muted-foreground">Вложено</dt>
							<dd className="tabular">{formatKzt(totals.invested_kzt)}</dd>
						</div>
					</dl>
					<DataStamp
						asOf={totals.as_of}
						label="Цены закрытия на"
						isTest={home.data.is_test}
					/>
				</div>
				{portfolio && <ValueChart portfolio={portfolio} />}
			</div>
			{portfolio && (
				<MetricStrip
					home={home}
					portfolio={portfolio}
				/>
			)}
		</section>
	)
}

function ValueChart({ portfolio }: { portfolio: PortfolioSummaryResponse }) {
	const valuations = useValuations(portfolio.id, '3M')
	const points = valuations.data?.points
	const series = useMemo(
		() => [
			{
				id: 'value',
				label: portfolio.name,
				kind: 'fact' as const,
				points: points ?? [],
			},
		],
		[points, portfolio.name],
	)
	if (valuations.isPending) return <Skeleton className="h-64 w-full" />
	if (valuations.isError || !points?.length) return null
	return (
		<FinanceChart
			series={series}
			formatValue={(value) => formatKzt(value)}
			formatAxis={formatAxis}
			ariaLabel={`Стоимость портфеля «${portfolio.name}» за 3 месяца`}
			caption="3 месяца"
			showHint={false}
			className="h-48 sm:h-56"
		/>
	)
}

function MetricStrip({
	home,
	portfolio,
}: {
	home: HomeResponse
	portfolio: PortfolioSummaryResponse
}) {
	const risk = usePortfolioRisk(portfolio.id)
	const run = home.latest_run
	const toTab = (tab: 'risk' | 'result' | 'overview') =>
		({
			to: '/portfolios/$portfolioId',
			params: { portfolioId: portfolio.id },
			search: { tab },
		}) as LinkOptions
	const model = risk.data?.model
	const status = risk.data?.limit_status
	return (
		<ul className="grid grid-cols-2 border-t lg:grid-cols-4 lg:[&>li]:border-r lg:[&>li]:border-b-0 lg:[&>li:last-child]:border-r-0 [&>li:nth-child(-n+2)]:border-b [&>li:nth-child(odd)]:border-r">
			<Metric
				name="ожидаемая доходность"
				label={
					<MetricHint term="expectedReturn">Ожидаемая доходность</MetricHint>
				}
				link={toTab('result')}
				loading={risk.isPending}
			>
				{model?.expected_return_pct ? (
					<span className="text-estimate">
						≈ {formatPercent(model.expected_return_pct.mid, { signed: true })}
					</span>
				) : (
					'—'
				)}
				<Hint>оценка за горизонт</Hint>
			</Metric>
			<Metric
				name="оценочный риск"
				label={<MetricHint term="var95">Оценочный риск</MetricHint>}
				link={toTab('risk')}
				loading={risk.isPending}
			>
				{model ? formatLoss(model.var_95_pct) : '—'}
				<Hint>
					лимит{' '}
					{home.profile_max_loss_pct === null
						? '—'
						: formatLoss(home.profile_max_loss_pct)}
				</Hint>
			</Metric>
			<Metric
				name="соответствие профилю"
				label="Соответствие профилю"
				link={toTab('risk')}
				loading={risk.isPending}
			>
				{status ? (
					<Badge variant={limitStatusMeta[status].variant}>
						{limitStatusMeta[status].label}
					</Badge>
				) : (
					'—'
				)}
				<Hint>по просадке за год</Hint>
			</Metric>
			{run ? (
				<Metric
					name="последнее решение"
					label="Последнее решение"
					link={{ to: '/analysis/$runId', params: { runId: run.id } }}
				>
					<RunStatusBadge status={run.status} />
					<Hint>расчёт от {formatDate(run.as_of)}</Hint>
				</Metric>
			) : (
				<Metric
					name="последнее решение"
					label="Последнее решение"
					link={{ to: '/analysis' }}
				>
					Анализа ещё не было
					<Hint>запустить анализ</Hint>
				</Metric>
			)}
		</ul>
	)
}

function Hint({ children }: { children: ReactNode }) {
	return (
		<span className="block text-xs font-normal text-subtle-foreground">
			{children}
		</span>
	)
}

function Metric({
	name,
	label,
	link,
	loading,
	children,
}: {
	name: string
	label: ReactNode
	link: LinkOptions
	loading?: boolean
	children: ReactNode
}) {
	return (
		<li className="relative">
			<div className="flex h-full flex-col gap-1.5 p-4 sm:px-5">
				<span className="relative z-10 w-fit text-xs text-muted-foreground">
					{label}
				</span>
				<span className="flex flex-col gap-1 tabular text-base font-semibold">
					{loading ? <Skeleton className="h-6 w-20" /> : children}
				</span>
			</div>
			<Link
				{...link}
				className="group absolute inset-0 transition-colors hover:bg-muted/50 focus-visible:-outline-offset-2"
			>
				<span className="sr-only">Открыть: {name}</span>
				<ChevronRight
					aria-hidden
					className="absolute top-4 right-3 size-4 text-subtle-foreground transition-transform group-hover:translate-x-0.5"
				/>
			</Link>
		</li>
	)
}
