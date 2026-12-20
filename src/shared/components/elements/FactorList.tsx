import type { FactorResponse } from '@/shared/api/contract'
import { formatNumber } from '@/shared/finance/format'
import { cn } from '@/shared/lib/cn'

export function FactorList({ factors }: { factors: FactorResponse[] }) {
	const scale = Math.max(
		...factors.map((factor) => Math.abs(factor.impact)),
		0.01,
	)
	return (
		<ul className="flex flex-col gap-3">
			{factors.map((factor) => {
				const positive = factor.impact >= 0
				return (
					<li
						key={factor.name}
						className="flex flex-col gap-1.5"
					>
						<div className="flex items-baseline justify-between gap-3 text-sm">
							<span>{factor.label}</span>
							<span
								className={cn(
									'tabular font-medium',
									positive ? 'text-positive' : 'text-negative',
								)}
							>
								{positive ? '+' : '−'}
								{formatNumber(Math.abs(factor.impact), 2)}
							</span>
						</div>
						<div className="grid h-1.5 grid-cols-2 gap-px overflow-hidden rounded-full bg-muted">
							<span className="flex justify-end">
								{!positive && (
									<span
										className="h-full rounded-l-full bg-negative"
										style={{
											width: `${(Math.abs(factor.impact) / scale) * 100}%`,
										}}
									/>
								)}
							</span>
							<span>
								{positive && (
									<span
										className="block h-full rounded-r-full bg-positive"
										style={{ width: `${(factor.impact / scale) * 100}%` }}
									/>
								)}
							</span>
						</div>
					</li>
				)
			})}
		</ul>
	)
}
