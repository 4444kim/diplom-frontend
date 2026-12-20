import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, type LinkOptions } from '@tanstack/react-router'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/components/ui/button'

interface PageHeaderProps {
	title: ReactNode
	description?: ReactNode
	backTo?: LinkOptions
	actions?: ReactNode
	className?: string
}

export function PageHeader({
	title,
	description,
	backTo,
	actions,
	className,
}: PageHeaderProps) {
	return (
		<header className={cn('flex flex-col gap-3', className)}>
			{backTo && (
				<Button
					asChild
					variant="ghost"
					size="sm"
					className="-ml-3 w-fit text-muted-foreground"
				>
					<Link {...backTo}>
						<ArrowLeft />
						Назад
					</Link>
				</Button>
			)}
			<div className="flex items-start justify-between gap-4">
				<div className="flex min-w-0 flex-col gap-1">
					<h1 className="text-title">{title}</h1>
					{description && (
						<p className="max-w-prose text-sm text-muted-foreground">
							{description}
						</p>
					)}
				</div>
				{actions && (
					<div className="flex shrink-0 items-center gap-2">{actions}</div>
				)}
			</div>
		</header>
	)
}
