import { cn } from '@/shared/lib/cn'

export type RiskLevelValue = 'LOW' | 'MEDIUM' | 'HIGH'

const meta: Record<
	RiskLevelValue,
	{ label: string; bars: number; tone: string }
> = {
	LOW: { label: 'Низкий', bars: 1, tone: 'bg-positive' },
	MEDIUM: { label: 'Средний', bars: 2, tone: 'bg-warning' },
	HIGH: { label: 'Высокий', bars: 3, tone: 'bg-negative' },
}

/** Уровень риска: число заполненных полосок и слово, цвет — дополнительный признак. */
export function RiskLevel({
	level,
	className,
}: {
	level: RiskLevelValue | null | undefined
	className?: string
}) {
	if (!level) return <span className="text-subtle-foreground">—</span>
	const item = meta[level]
	return (
		<span className={cn('inline-flex items-center gap-1.5 text-sm', className)}>
			<span
				aria-hidden
				className="flex items-end gap-0.5"
			>
				{[1, 2, 3].map((bar) => (
					<span
						key={bar}
						className={cn(
							'w-1 rounded-[1px]',
							bar === 1 ? 'h-1.5' : bar === 2 ? 'h-2.5' : 'h-3.5',
							bar <= item.bars ? item.tone : 'bg-border-strong',
						)}
					/>
				))}
			</span>
			{item.label}
		</span>
	)
}
