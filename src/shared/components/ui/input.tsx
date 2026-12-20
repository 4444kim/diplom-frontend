import type { ComponentProps } from 'react'
import { cn } from '@/shared/lib/cn'

function Input({ className, type, ...props }: ComponentProps<'input'>) {
	return (
		<input
			type={type}
			data-slot="input"
			className={cn(
				'h-11 w-full min-w-0 rounded-md border border-input bg-card px-3 text-base transition-colors outline-none placeholder:text-subtle-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/15 md:h-10 md:text-sm',
				className,
			)}
			{...props}
		/>
	)
}

export { Input }
