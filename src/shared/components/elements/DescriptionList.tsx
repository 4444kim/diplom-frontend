import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

export interface DescriptionItem {
	label: ReactNode
	value: ReactNode
	hint?: ReactNode
}

interface DescriptionListProps {
	items: DescriptionItem[]
	className?: string
}

export function DescriptionList({ items, className }: DescriptionListProps) {
	return (
		<dl className={cn('flex flex-col divide-y', className)}>
			{items.map((item, index) => (
				<div
					key={index}
					className="flex items-baseline justify-between gap-4 py-2.5 first:pt-0 last:pb-0"
				>
					<dt className="flex flex-col text-sm text-muted-foreground">
						{item.label}
						{item.hint && (
							<span className="text-xs text-subtle-foreground">
								{item.hint}
							</span>
						)}
					</dt>
					<dd className="text-right tabular text-sm font-medium">
						{item.value}
					</dd>
				</div>
			))}
		</dl>
	)
}
