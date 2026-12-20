import { CircleHelp } from 'lucide-react'
import { Popover } from 'radix-ui'
import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import { glossary, type GlossaryTerm } from './glossary'

/**
 * Название показателя с подсказкой. Открывается нажатием, поэтому работает и на сенсорных экранах.
 */
export function MetricHint({
	term,
	children,
	className,
}: {
	term: GlossaryTerm
	children?: ReactNode
	className?: string
}) {
	const entry = glossary[term]
	return (
		<span className={cn('inline-flex items-center gap-1', className)}>
			{children}
			<Popover.Root>
				<Popover.Trigger
					type="button"
					aria-label={`Что такое «${entry.title}»`}
					className="-m-1.5 inline-flex size-6 items-center justify-center rounded-sm text-subtle-foreground transition-colors hover:text-foreground"
				>
					<CircleHelp className="size-3.5" />
				</Popover.Trigger>
				<Popover.Portal>
					<Popover.Content
						side="top"
						align="start"
						sideOffset={6}
						collisionPadding={12}
						className="z-50 w-72 max-w-[calc(100vw-1.5rem)] animate-in rounded-md border bg-popover p-3 text-sm text-popover-foreground shadow-lg shadow-black/40 fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0"
					>
						<p className="font-medium">{entry.title}</p>
						<p className="mt-1 text-muted-foreground">{entry.text}</p>
					</Popover.Content>
				</Popover.Portal>
			</Popover.Root>
		</span>
	)
}
