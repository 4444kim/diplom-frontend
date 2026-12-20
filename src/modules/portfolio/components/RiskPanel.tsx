import { Link } from '@tanstack/react-router'
import { DescriptionList } from '@/shared/components/elements/DescriptionList'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import { MetricsGrid } from '@/shared/components/elements/MetricsGrid'
import { Section } from '@/shared/components/elements/Section'
import { CardSkeleton } from '@/shared/components/elements/Skeletons'
import { formatLoss, formatPercent } from '@/shared/finance/format'
import {
	Alert,
	AlertDescription,
	AlertTitle,
} from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from '@/shared/components/ui/card'
import { limitStatusMeta } from '../lib/labels'
import { usePortfolioRisk } from '../queries/queries'

const alertVariant = {
	WITHIN: 'positive',
	NEAR: 'warning',
	ABOVE: 'negative',
	UNKNOWN: 'neutral',
} as const

export function RiskPanel({
	portfolioId,
	capitalKzt,
	readOnly,
}: {
	portfolioId: string
	capitalKzt: number
	readOnly: boolean
}) {
	const risk = usePortfolioRisk(portfolioId)

	if (risk.isPending) return <CardSkeleton lines={5} />
	if (risk.isError)
		return (
			<ErrorState
				error={risk.error}
				onRetry={() => void risk.refetch()}
			/>
		)

	const data = risk.data
	const status = limitStatusMeta[data.limit_status]

	return (
		<div className="flex flex-col gap-6">
			<Alert variant={alertVariant[data.limit_status]}>
				<AlertTitle>
					{status.label}
					{data.max_loss_pct !== null &&
						` · ваш лимит ${formatPercent(data.max_loss_pct, { fractionDigits: 0 })}`}
				</AlertTitle>
				<AlertDescription>{status.description}</AlertDescription>
			</Alert>
			{data.model && (
				<Section
					title="Оценка модели"
					description="На дату текущей версии портфеля."
				>
					<MetricsGrid
						metrics={data.model}
						capitalKzt={capitalKzt}
					/>
				</Section>
			)}
			<Card>
				<CardHeader>
					<CardTitle>По фактической истории за год</CardTitle>
				</CardHeader>
				<CardContent>
					<DescriptionList
						items={[
							{
								label: 'Доходность',
								value: formatPercent(data.historical.return_1y_pct, {
									signed: true,
								}),
							},
							{
								label: 'Волатильность',
								value: formatPercent(data.historical.volatility_1y_pct),
							},
							{
								label: 'Наибольшая просадка',
								value: formatLoss(data.historical.max_drawdown_1y_pct),
								hint: 'не равна максимально возможной потере',
							},
						]}
					/>
				</CardContent>
			</Card>
			{!readOnly && (
				<Button
					asChild
					variant="outline"
					className="w-full sm:w-fit"
				>
					<Link
						to="/portfolios/$portfolioId/optimize"
						params={{ portfolioId }}
					>
						Оптимизировать риск
					</Link>
				</Button>
			)}
		</div>
	)
}
