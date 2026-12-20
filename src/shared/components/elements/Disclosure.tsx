import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

interface DisclosureProps {
	summary: ReactNode
	children: ReactNode
	defaultOpen?: boolean
	className?: string
}

export function Disclosure({
	summary,
	children,
	defaultOpen,
	className,
}: DisclosureProps) {
	return (
		<details
			open={defaultOpen}
			className={cn('group rounded-lg border bg-card', className)}
		>
			<summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-medium [&::-webkit-details-marker]:hidden">
				{summary}
				<ChevronDown
					aria-hidden
					className="size-4 shrink-0 text-muted-foreground transition-transform duration-(--duration-fast) group-open:rotate-180"
				/>
			</summary>
			<div className="border-t px-4 py-4">{children}</div>
		</details>
	)
}
