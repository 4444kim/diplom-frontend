import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

type SectionProps = Omit<ComponentProps<'section'>, 'title'> & {
	title: ReactNode
	description?: ReactNode
	action?: ReactNode
}

export function Section({
	title,
	description,
	action,
	className,
	children,
	...props
}: SectionProps) {
	return (
		<section
			className={cn('flex flex-col gap-3', className)}
			{...props}
		>
			<div className="flex items-end justify-between gap-3">
				<div className="flex flex-col gap-0.5">
					<h2 className="text-base">{title}</h2>
					{description && (
						<p className="text-sm text-muted-foreground">{description}</p>
					)}
				</div>
				{action}
			</div>
			{children}
		</section>
	)
}
