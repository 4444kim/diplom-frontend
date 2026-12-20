import { Link } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import type { DepositObservedResponse } from '@/shared/api/contract'
import { FinanceChart } from '@/shared/charts/FinanceChart'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import { Segmented } from '@/shared/components/elements/Segmented'
import { Change } from '@/shared/finance/Change'
import {
	DepositExpectation,
	formatPoints,
} from '@/shared/finance/DepositExpectation'
import { MetricHint } from '@/shared/finance/MetricHint'
import { formatDate, formatKzt, formatPercent } from '@/shared/finance/format'
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/shared/components/ui/card'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { valuationPeriods, type ValuationPeriod } from '../lib/periods'
import { useDepositComparison } from '../queries/queries'
import { ObservationCard } from './ObservationCard'

const formatAxis = (value: number) =>
	formatKzt(value, { compact: true, fractionDigits: 2 })

/** Вкладка «Результат» (Flow 7.6 и 11): факт против депозита, ожидание отдельно, наблюдение. */
export function ResultPanel({
	portfolioId,
	readOnly,
}: {
	portfolioId: string
	readOnly: boolean
}) {
	const [period, setPeriod] = useState<ValuationPeriod>('ALL')
	const comparison = useDepositComparison(portfolioId, period)

	return (
		<div className="flex flex-col gap-6">
			<Card>
				<CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
					<div className="flex flex-col gap-1">
						<CardTitle>Портфель против депозита, факт</CardTitle>
						<CardDescription>
							Та же сумма, та же дата начала, всё в тенге. Стоимость портфеля —
							по фактическим ценам закрытия.
						</CardDescription>
					</div>
					<Segmented
						label="Период сравнения"
						value={period}
						options={valuationPeriods}
						onChange={setPeriod}
					/>
				</CardHeader>
				<CardContent>
					{comparison.isPending ? (
						<Skeleton className="h-80 w-full" />
					) : comparison.isError ? (
						<ErrorState
							error={comparison.error}
							onRetry={() => void comparison.refetch()}
						/>
					) : comparison.data.observed ? (
						<Observed observed={comparison.data.observed} />
					) : (
						<p className="text-sm text-muted-foreground">
							Для сравнения нужно хотя бы две даты оценки портфеля. Сравнение
							появится после следующего торгового дня.
						</p>
					)}
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Ожидание против депозита</CardTitle>
					<CardDescription>
						Прогноз модели для текущего состава на горизонт наблюдения. Не
						смешивается с фактом выше.
					</CardDescription>
				</CardHeader>
				<CardContent>
					{comparison.data?.expected ? (
						<DepositExpectation expectation={comparison.data.expected} />
					) : comparison.isPending ? (
						<Skeleton className="h-40 w-full" />
					) : (
						<p className="text-sm text-muted-foreground">
							Модель не смогла оценить текущий состав, поэтому ожидаемое
							сравнение недоступно.
						</p>
					)}
				</CardContent>
			</Card>

			<div className="grid gap-6 lg:grid-cols-2">
				<ObservationCard
					portfolioId={portfolioId}
					readOnly={readOnly}
				/>
				{comparison.data && (
					<Card>
						<CardHeader>
							<CardTitle>Чем портфель отличается от депозита</CardTitle>
						</CardHeader>
						<CardContent className="flex flex-col gap-3 text-sm">
							<p className="text-muted-foreground">
								{comparison.data.risk_note}
							</p>
							<dl className="flex flex-col gap-1 text-xs text-muted-foreground">
								<div>
									<dt className="inline">Ставка: </dt>
									<dd className="inline text-foreground">
										{formatPercent(comparison.data.rate.rate_annual_pct)}{' '}
										годовых, капитализация ежемесячно, на{' '}
										{formatDate(comparison.data.rate.as_of)}
									</dd>
								</div>
								<div>
									<dt className="inline">Источник: </dt>
									<dd className="inline text-foreground">
										{comparison.data.rate.source}
									</dd>
								</div>
							</dl>
							<Link
								to="/profile/methodology"
								className="w-fit text-primary underline-offset-4 hover:underline"
							>
								Как считается сравнение
							</Link>
						</CardContent>
					</Card>
				)}
			</div>
		</div>
	)
}

function Observed({ observed }: { observed: DepositObservedResponse }) {
	const series = useMemo(
		() => [
			{
				id: 'portfolio',
				label: 'Портфель',
				kind: 'fact' as const,
				points: observed.series.map((point) => ({
					date: point.date,
					value: point.portfolio_kzt,
				})),
			},
			{
				id: 'deposit',
				label: 'Депозит',
				kind: 'deposit' as const,
				points: observed.series.map((point) => ({
					date: point.date,
					value: point.deposit_kzt,
				})),
			},
		],
		[observed],
	)
	const difference = Number(observed.difference_kzt)
	return (
		<div className="flex flex-col gap-5">
			<dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
				<div className="flex flex-col gap-0.5">
					<dt className="text-xs text-muted-foreground">Портфель</dt>
					<dd className="text-title font-semibold">
						<Change
							percent={observed.portfolio_return_pct}
							hideIcon
						/>
					</dd>
					<dd className="tabular text-xs text-muted-foreground">
						{formatKzt(observed.portfolio_value_kzt)}
					</dd>
				</div>
				<div className="flex flex-col gap-0.5">
					<dt className="text-xs text-muted-foreground">
						<MetricHint term="deposit">Депозит</MetricHint>
					</dt>
					<dd className="tabular text-title font-semibold text-deposit">
						{formatPercent(observed.deposit_return_pct, { signed: true })}
					</dd>
					<dd className="tabular text-xs text-muted-foreground">
						{formatKzt(observed.deposit_value_kzt)}
					</dd>
				</div>
				<div className="col-span-2 flex flex-col gap-0.5">
					<dt className="text-xs text-muted-foreground">Разница за период</dt>
					<dd className="tabular text-title font-semibold">
						{formatKzt(difference, { signed: true })}
					</dd>
					<dd className="text-xs text-muted-foreground">
						{formatPoints(observed.difference_pp)} п. п.{' '}
						{difference >= 0 ? 'в пользу портфеля' : 'в пользу депозита'}, с{' '}
						{formatDate(observed.from)} по {formatDate(observed.to)}
					</dd>
				</div>
			</dl>
			<FinanceChart
				series={series}
				area={false}
				formatValue={(value) => formatKzt(value)}
				formatAxis={formatAxis}
				ariaLabel="Стоимость портфеля и депозита с той же суммой"
			/>
			<p className="text-xs text-muted-foreground">
				Проценты по депозиту начисляются раз в месяц, поэтому его линия
				ступенчатая. Полных месяцев в периоде: {observed.months}.
			</p>
		</div>
	)
}
