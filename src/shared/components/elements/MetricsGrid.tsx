import type { MetricsResponse } from '@/shared/api/contract'
import { StatGrid, StatTile } from '@/shared/components/elements/StatTile'
import {
	formatKzt,
	formatLoss,
	formatPercent,
	formatRange,
} from '@/shared/finance/format'

interface MetricsGridProps {
	metrics: MetricsResponse
	capitalKzt?: number
}

export function MetricsGrid({ metrics, capitalKzt }: MetricsGridProps) {
	const lossKzt = capitalKzt ? (capitalKzt * metrics.cvar_95_pct) / 100 : null
	return (
		<StatGrid>
			<StatTile
				label="Ожидаемая доходность"
				value={formatPercent(metrics.expected_return_pct.mid, { signed: true })}
				hint={`диапазон ${formatRange(metrics.expected_return_pct.low, metrics.expected_return_pct.high)}`}
			/>
			<StatTile
				label="Потеря в плохом сценарии"
				value={formatLoss(metrics.cvar_95_pct)}
				hint={lossKzt ? `≈ ${formatKzt(-lossKzt)} · CVaR 95%` : 'CVaR 95%'}
			/>
			<StatTile
				label="Волатильность"
				value={formatPercent(metrics.volatility_pct)}
				hint="годовая"
			/>
			<StatTile
				label="Наибольшая просадка"
				value={formatLoss(metrics.max_drawdown_pct)}
				hint="оценка за горизонт"
			/>
		</StatGrid>
	)
}
