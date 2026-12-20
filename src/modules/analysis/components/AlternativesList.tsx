import type {
	AlternativeResponse,
	MetricsResponse,
} from '@/shared/api/contract'
import { formatLoss, formatPercent } from '@/shared/finance/format'
import { cn } from '@/shared/lib/cn'

interface AlternativesListProps {
	current: MetricsResponse
	alternatives: AlternativeResponse[]
}

export function AlternativesList({
	current,
	alternatives,
}: AlternativesListProps) {
	const rows = [
		{
			code: 'CURRENT',
			label: 'Рекомендованный',
			metrics: current,
			positions: null,
		},
		...alternatives.map((item) => ({
			code: item.code,
			label: item.label,
			metrics: item.metrics,
			positions: item.allocation.length,
		})),
	]
	return (
		<div className="overflow-x-auto">
			<table className="w-full min-w-md text-sm">
				<thead className="text-left text-muted-foreground">
					<tr>
						<th className="py-2 pr-3 font-normal">Вариант</th>
						<th className="px-3 py-2 text-right font-normal">Доходность</th>
						<th className="px-3 py-2 text-right font-normal">Потеря, CVaR</th>
						<th className="py-2 pl-3 text-right font-normal">Волатильность</th>
					</tr>
				</thead>
				<tbody className="divide-y">
					{rows.map((row) => (
						<tr
							key={row.code}
							className={cn(row.code === 'CURRENT' && 'font-medium')}
						>
							<td className="py-2.5 pr-3">{row.label}</td>
							<td className="px-3 py-2.5 text-right tabular">
								{formatPercent(row.metrics.expected_return_pct.mid, {
									signed: true,
								})}
							</td>
							<td className="px-3 py-2.5 text-right tabular">
								{formatLoss(row.metrics.cvar_95_pct)}
							</td>
							<td className="py-2.5 pl-3 text-right tabular">
								{formatPercent(row.metrics.volatility_pct)}
							</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
	)
}
