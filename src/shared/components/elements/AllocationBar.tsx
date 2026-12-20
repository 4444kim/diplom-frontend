import { cn } from '@/shared/lib/cn'
import { formatShare } from '@/shared/finance/format'

const colors = [
	'bg-chart-1',
	'bg-chart-2',
	'bg-chart-3',
	'bg-chart-4',
	'bg-chart-5',
	'bg-chart-6',
]

export const allocationColor = (index: number) =>
	colors[index % colors.length] ?? 'bg-chart-6'

interface AllocationBarProps {
	items: { label: string; weight: number }[]
	className?: string
	showLegend?: boolean
}

export function AllocationBar({
	items,
	className,
	showLegend = false,
}: AllocationBarProps) {
	return (
		<div className={cn('flex flex-col gap-3', className)}>
			<div
				role="img"
				aria-label={items
					.map((item) => `${item.label} ${formatShare(item.weight)}`)
					.join(', ')}
				className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-muted"
			>
				{items.map((item, index) => (
					<span
						key={item.label}
						className={cn(
							'h-full first:rounded-l-full last:rounded-r-full',
							allocationColor(index),
						)}
						style={{ width: `${item.weight * 100}%` }}
					/>
				))}
			</div>
			{showLegend && (
				<ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
					{items.map((item, index) => (
						<li
							key={item.label}
							className="flex items-center gap-1.5"
						>
							<span
								className={cn('size-2 rounded-full', allocationColor(index))}
							/>
							{item.label}
							<span className="tabular text-foreground">
								{formatShare(item.weight)}
							</span>
						</li>
					))}
				</ul>
			)}
		</div>
	)
}
