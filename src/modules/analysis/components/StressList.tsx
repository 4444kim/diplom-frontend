import type { StressResponse } from '@/shared/api/contract'
import { formatKzt, formatLoss } from '@/shared/finance/format'

export function StressList({
	items,
	capitalKzt,
}: {
	items: StressResponse[]
	capitalKzt: number
}) {
	return (
		<div className="flex flex-col gap-3">
			<ul className="flex flex-col divide-y">
				{items.map((item) => (
					<li
						key={item.scenario}
						className="flex items-start justify-between gap-4 py-3 first:pt-0"
					>
						<span className="flex flex-col gap-0.5">
							<span className="text-sm font-medium">{item.scenario}</span>
							<span className="text-sm text-muted-foreground">
								{item.description}
							</span>
						</span>
						<span className="flex shrink-0 flex-col items-end">
							<span className="tabular font-medium text-negative">
								{formatLoss(item.loss_pct)}
							</span>
							<span className="tabular text-xs text-muted-foreground">
								{formatKzt((-capitalKzt * item.loss_pct) / 100)}
							</span>
						</span>
					</li>
				))}
			</ul>
			<p className="text-xs text-muted-foreground">
				Сценарии построены на исторических эпизодах. Это не предел возможных
				потерь.
			</p>
		</div>
	)
}
