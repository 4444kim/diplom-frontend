import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

interface StatTileProps {
	label: ReactNode
	value: ReactNode
	hint?: ReactNode
	className?: string
}

export function StatTile({ label, value, hint, className }: StatTileProps) {
	return (
		<div
			className={cn(
				'flex flex-col gap-1 rounded-md border bg-background/40 px-3 py-2.5',
				className,
			)}
		>
			<span className="text-xs text-muted-foreground">{label}</span>
			<span className="tabular text-base font-semibold">{value}</span>
			{hint && <span className="text-xs text-subtle-foreground">{hint}</span>}
		</div>
	)
}

export function StatGrid({
	children,
	className,
}: {
	children: ReactNode
	className?: string
}) {
	return (
		<div className={cn('grid grid-cols-2 gap-2 lg:grid-cols-4', className)}>
			{children}
		</div>
	)
}
