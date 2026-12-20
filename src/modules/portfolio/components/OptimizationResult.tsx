import { CircleOff, LoaderCircle } from 'lucide-react'
import { Link, useNavigate } from '@tanstack/react-router'
import type { MetricsResponse } from '@/shared/api/contract'
import { errorMessage } from '@/shared/api/errors'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import { PageHeader } from '@/shared/components/elements/PageHeader'
import { Section } from '@/shared/components/elements/Section'
import { PageSkeleton } from '@/shared/components/elements/Skeletons'
import { SubmitButton } from '@/shared/components/elements/SubmitButton'
import { DataStamp } from '@/shared/finance/DataStamp'
import {
	formatKzt,
	formatLoss,
	formatPercent,
	formatShare,
} from '@/shared/finance/format'
import { useIdempotencyKey } from '@/shared/hooks/useIdempotencyKey'
import { cn } from '@/shared/lib/cn'
import {
	Alert,
	AlertDescription,
	AlertTitle,
} from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { Card, CardContent } from '@/shared/components/ui/card'
import { reasonOf } from '../lib/reasons'
import { objectiveMeta } from '../lib/labels'
import { useSaveOptimization } from '../queries/mutations'
import { useOptimization } from '../queries/queries'

function MetricRow({
	label,
	before,
	after,
	format,
	lowerIsBetter,
}: {
	label: string
	before: number
	after: number
	format: (value: number) => string
	lowerIsBetter: boolean
}) {
	const better = lowerIsBetter ? after < before : after > before
	return (
		<tr>
			<td className="py-2.5 pr-3 text-muted-foreground">{label}</td>
			<td className="px-3 py-2.5 text-right tabular">{format(before)}</td>
			<td
				className={cn(
					'py-2.5 pl-3 text-right tabular font-medium',
					after !== before && (better ? 'text-positive' : 'text-negative'),
				)}
			>
				{format(after)}
			</td>
		</tr>
	)
}

function MetricsComparison({
	before,
	after,
}: {
	before: MetricsResponse
	after: MetricsResponse
}) {
	const signed = (value: number) => formatPercent(value, { signed: true })
	return (
		<table className="w-full text-sm">
			<thead className="text-left text-muted-foreground">
				<tr>
					<th className="py-2 pr-3 font-normal" />
					<th className="px-3 py-2 text-right font-normal">Было</th>
					<th className="py-2 pl-3 text-right font-normal">Предложено</th>
				</tr>
			</thead>
			<tbody className="divide-y">
				<MetricRow
					label="Ожидаемая доходность"
					before={before.expected_return_pct.mid}
					after={after.expected_return_pct.mid}
					format={signed}
					lowerIsBetter={false}
				/>
				<MetricRow
					label="Потеря, CVaR 95%"
					before={before.cvar_95_pct}
					after={after.cvar_95_pct}
					format={formatLoss}
					lowerIsBetter
				/>
				<MetricRow
					label="Волатильность"
					before={before.volatility_pct}
					after={after.volatility_pct}
					format={(value) => formatPercent(value)}
					lowerIsBetter
				/>
			</tbody>
		</table>
	)
}

export function OptimizationResult({
	portfolioId,
	runId,
}: {
	portfolioId: string
	runId: string
}) {
	const navigate = useNavigate()
	const optimization = useOptimization(runId)
	const save = useSaveOptimization(portfolioId, runId)
	const idempotency = useIdempotencyKey()

	if (optimization.isPending) return <PageSkeleton />
	if (optimization.isError)
		return (
			<ErrorState
				error={optimization.error}
				onRetry={() => void optimization.refetch()}
			/>
		)

	const data = optimization.data
	const header = (
		<PageHeader
			backTo={{
				to: '/portfolios/$portfolioId/optimize',
				params: { portfolioId },
			}}
			title="Было и предложено"
			description={objectiveMeta[data.objective].label}
		/>
	)

	if (data.status === 'QUEUED' || data.status === 'RUNNING')
		return (
			<div className="flex flex-col gap-6">
				{header}
				<Card>
					<CardContent className="flex items-center gap-3 py-2">
						<LoaderCircle className="size-5 animate-spin text-primary motion-reduce:animate-none" />
						<span>Пересчитываем доли с учётом вашего лимита…</span>
					</CardContent>
				</Card>
			</div>
		)

	if (data.status !== 'READY') {
		const reason = reasonOf(data.reason_code)
		return (
			<div className="flex flex-col gap-6">
				{header}
				<Alert variant="warning">
					<CircleOff />
					<AlertTitle>{reason.title}</AlertTitle>
					<AlertDescription>
						<p>{reason.description}</p>
						<p className="font-medium">{reason.fix}</p>
					</AlertDescription>
				</Alert>
				<Button
					asChild
					className="w-fit"
				>
					<Link
						to="/portfolios/$portfolioId/optimize"
						params={{ portfolioId }}
					>
						Изменить условия
					</Link>
				</Button>
			</div>
		)
	}

	const changes = [...data.changes].sort(
		(left, right) => Math.abs(right.change) - Math.abs(left.change),
	)

	return (
		<div className="flex flex-col gap-6">
			{header}
			<div className="grid gap-6 lg:grid-cols-2">
				<Section title="Цена изменения">
					{data.metrics_before && data.metrics_after && (
						<MetricsComparison
							before={data.metrics_before}
							after={data.metrics_after}
						/>
					)}
					<p className="text-sm text-muted-foreground">
						Оборот {formatPercent(data.turnover_pct)} портфеля · около{' '}
						{formatKzt(data.turnover_kzt)} нужно перераспределить.
					</p>
				</Section>
				<Section title="Изменение долей">
					<ul className="flex flex-col divide-y text-sm">
						{changes.map((change) => (
							<li
								key={change.ticker}
								className="grid grid-cols-[4rem_1fr_auto] items-center gap-3 py-2"
							>
								<span className="font-medium">{change.ticker}</span>
								<span className="tabular text-muted-foreground">
									{formatShare(change.current_weight)} →{' '}
									{formatShare(change.proposed_weight)}
								</span>
								<span
									className={cn(
										'text-right tabular font-medium',
										change.change > 0
											? 'text-positive'
											: change.change < 0
												? 'text-negative'
												: 'text-muted-foreground',
									)}
								>
									{change.change > 0 ? '+' : ''}
									{formatShare(change.change)}
								</span>
							</li>
						))}
					</ul>
				</Section>
			</div>
			{save.isError && (
				<Alert variant="negative">
					<AlertDescription>{errorMessage(save.error)}</AlertDescription>
				</Alert>
			)}
			{!data.is_current && !data.saved_version_id && (
				<Alert variant="warning">
					<AlertDescription>
						Портфель изменился после расчёта. Запустите оптимизацию снова.
					</AlertDescription>
				</Alert>
			)}
			<div className="flex flex-col gap-3 sm:flex-row">
				{data.saved_version_id ? (
					<Button asChild>
						<Link
							to="/portfolios/$portfolioId"
							params={{ portfolioId }}
							search={{ tab: 'history' }}
						>
							Открыть сохранённую версию
						</Link>
					</Button>
				) : (
					<SubmitButton
						type="button"
						size="lg"
						disabled={!data.is_current}
						pending={save.isPending}
						onClick={() =>
							save.mutate(idempotency.key, {
								onSuccess: () =>
									void navigate({
										to: '/portfolios/$portfolioId',
										params: { portfolioId },
										search: { tab: 'history' },
									}),
							})
						}
					>
						Сохранить как новую версию
					</SubmitButton>
				)}
				<Button
					asChild
					variant="outline"
					size="lg"
				>
					<Link
						to="/portfolios/$portfolioId"
						params={{ portfolioId }}
					>
						Оставить как есть
					</Link>
				</Button>
			</div>
			<DataStamp
				asOf={data.as_of}
				label={`Расчёт ${data.model_version ?? ''}, цены на`}
				isTest={data.is_test}
			/>
		</div>
	)
}
