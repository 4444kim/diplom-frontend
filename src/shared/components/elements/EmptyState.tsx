import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

interface EmptyStateProps {
	icon: LucideIcon
	title: string
	description?: ReactNode
	action?: ReactNode
	className?: string
}

export function EmptyState({
	icon: Icon,
	title,
	description,
	action,
	className,
}: EmptyStateProps) {
	return (
		<div
			className={cn(
				'flex flex-col items-center gap-3 rounded-lg border border-dashed border-border-strong px-6 py-10 text-center',
				className,
			)}
		>
			<span className="flex size-11 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
				<Icon
					aria-hidden
					className="size-5"
				/>
			</span>
			<div className="flex max-w-sm flex-col gap-1">
				<p className="font-medium">{title}</p>
				{description && (
					<p className="text-sm text-muted-foreground">{description}</p>
				)}
			</div>
			{action}
		</div>
	)
}
