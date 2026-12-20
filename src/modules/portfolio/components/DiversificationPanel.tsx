import { AllocationBar } from '@/shared/components/elements/AllocationBar'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import { CardSkeleton } from '@/shared/components/elements/Skeletons'
import { StatGrid, StatTile } from '@/shared/components/elements/StatTile'
import { formatNumber, formatPercent } from '@/shared/finance/format'
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/shared/components/ui/card'
import { usePortfolioRisk } from '../queries/queries'

const toItems = (items: { name: string; weight_pct: number }[]) =>
	items.map((item) => ({ label: item.name, weight: item.weight_pct / 100 }))

export function DiversificationPanel({ portfolioId }: { portfolioId: string }) {
	const risk = usePortfolioRisk(portfolioId)

	if (risk.isPending) return <CardSkeleton lines={5} />
	if (risk.isError)
		return (
			<ErrorState
				error={risk.error}
				onRetry={() => void risk.refetch()}
			/>
		)

	const { concentration, sectors, types, contributions } = risk.data
	const maxContribution = Math.max(
		...contributions.map((item) => item.risk_contribution_pct),
		1,
	)

	return (
		<div className="flex flex-col gap-6">
			<StatGrid className="lg:grid-cols-3">
				<StatTile
					label="Крупнейшая позиция"
					value={concentration.top_ticker ?? '—'}
					hint={formatPercent(concentration.top_weight_pct)}
				/>
				<StatTile
					label="Эффективное число позиций"
					value={formatNumber(concentration.effective_positions, 1)}
					hint="с учётом весов"
				/>
				<StatTile
					label="Индекс концентрации"
					value={formatNumber(concentration.hhi, 3)}
					hint="HHI, меньше — лучше"
				/>
			</StatGrid>
			<div className="grid gap-6 lg:grid-cols-2">
				<Card>
					<CardHeader>
						<CardTitle>По секторам</CardTitle>
					</CardHeader>
					<CardContent>
						<AllocationBar
							items={toItems(sectors)}
							showLegend
						/>
					</CardContent>
				</Card>
				<Card>
					<CardHeader>
						<CardTitle>По типам</CardTitle>
					</CardHeader>
					<CardContent>
						<AllocationBar
							items={toItems(types)}
							showLegend
						/>
					</CardContent>
				</Card>
			</div>
			<Card>
				<CardHeader>
					<CardTitle>Вклад в риск</CardTitle>
					<CardDescription>
						Много бумаг ещё не значит низкий риск: похожие активы падают вместе.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<ul className="flex flex-col gap-3">
						{contributions.map((item) => (
							<li
								key={item.ticker}
								className="grid grid-cols-[4rem_1fr_auto] items-center gap-3 text-sm"
							>
								<span className="font-medium">{item.ticker}</span>
								<span className="h-2 overflow-hidden rounded-full bg-muted">
									<span
										className="block h-full rounded-full bg-chart-1"
										style={{
											width: `${(item.risk_contribution_pct / maxContribution) * 100}%`,
										}}
									/>
								</span>
								<span className="w-28 text-right tabular text-muted-foreground">
									{formatPercent(item.risk_contribution_pct)} при доле{' '}
									{formatPercent(item.weight_pct, { fractionDigits: 0 })}
								</span>
							</li>
						))}
					</ul>
				</CardContent>
			</Card>
		</div>
	)
}
