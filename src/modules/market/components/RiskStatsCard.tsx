import type { InstrumentStatsResponse } from '@/shared/api/contract'
import { StatGrid, StatTile } from '@/shared/components/elements/StatTile'
import {
	formatDate,
	formatLoss,
	formatPercent,
	formatUsd,
} from '@/shared/finance/format'
import {
	Alert,
	AlertDescription,
	AlertTitle,
} from '@/shared/components/ui/alert'
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/shared/components/ui/card'

export function RiskStatsCard({ stats }: { stats: InstrumentStatsResponse }) {
	return (
		<Card>
			<CardHeader>
				<CardTitle>Риск по истории</CardTitle>
				<CardDescription>
					Расчёт по {stats.bars_count} торговым дням с{' '}
					{formatDate(stats.history_from)}. Прошлые колебания не ограничивают
					будущие.
				</CardDescription>
			</CardHeader>
			<CardContent className="flex flex-col gap-4">
				{!stats.enough_history && (
					<Alert variant="warning">
						<AlertTitle>Короткая история котировок</AlertTitle>
						<AlertDescription>
							Нужен хотя бы год торгов. Показатели ниже неполные, а модель не
							оценивает этот инструмент.
						</AlertDescription>
					</Alert>
				)}
				<StatGrid>
					<StatTile
						label="Доходность за год"
						value={formatPercent(stats.return_1y_pct, { signed: true })}
					/>
					<StatTile
						label="Волатильность"
						value={formatPercent(stats.volatility_1y_pct)}
						hint="годовая"
					/>
					<StatTile
						label="Наибольшая просадка"
						value={formatLoss(stats.max_drawdown_1y_pct)}
						hint="за год, от пика"
					/>
					<StatTile
						label="Диапазон 52 недель"
						value={`${formatUsd(stats.low_52w_usd, { fractionDigits: 0 })} – ${formatUsd(stats.high_52w_usd, { fractionDigits: 0 })}`}
					/>
				</StatGrid>
			</CardContent>
		</Card>
	)
}
