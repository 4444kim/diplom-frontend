import { ChevronRight, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, type LinkOptions } from '@tanstack/react-router'
import { cn } from '@/shared/lib/cn'

export interface LinkListItem {
	id: string
	link: LinkOptions
	label: ReactNode
	description?: ReactNode
	icon?: LucideIcon
	trailing?: ReactNode
}

export function LinkList({
	items,
	className,
}: {
	items: LinkListItem[]
	className?: string
}) {
	return (
		<ul
			className={cn(
				'flex flex-col divide-y overflow-hidden rounded-lg border bg-card',
				className,
			)}
		>
			{items.map((item) => (
				<li key={item.id}>
					<Link
						{...item.link}
						className="flex min-h-14 items-center gap-3 px-4 py-3 transition-colors hover:bg-muted focus-visible:bg-muted"
					>
						{item.icon && (
							<item.icon
								aria-hidden
								className="size-5 shrink-0 text-muted-foreground"
							/>
						)}
						<span className="flex min-w-0 flex-1 flex-col">
							<span className="font-medium">{item.label}</span>
							{item.description && (
								<span className="truncate text-sm text-muted-foreground">
									{item.description}
								</span>
							)}
						</span>
						{item.trailing}
						<ChevronRight
							aria-hidden
							className="size-4 shrink-0 text-subtle-foreground"
						/>
					</Link>
				</li>
			))}
		</ul>
	)
}
