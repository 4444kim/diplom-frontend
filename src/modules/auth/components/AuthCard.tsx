import type { ReactNode } from 'react'

interface AuthCardProps {
	title: string
	description?: ReactNode
	children: ReactNode
	footer?: ReactNode
}

export function AuthCard({
	title,
	description,
	children,
	footer,
}: AuthCardProps) {
	return (
		<div className="flex w-full max-w-sm flex-col gap-6">
			<div className="flex flex-col gap-1.5">
				<h1 className="text-title">{title}</h1>
				{description && (
					<p className="text-sm text-muted-foreground">{description}</p>
				)}
			</div>
			{children}
			{footer && (
				<div className="text-center text-sm text-muted-foreground">
					{footer}
				</div>
			)}
		</div>
	)
}
