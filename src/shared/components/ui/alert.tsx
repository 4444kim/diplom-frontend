import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'
import { cn } from '@/shared/lib/cn'

const alertVariants = cva(
	'grid w-full grid-cols-[0_1fr] items-start gap-y-1 rounded-lg px-4 py-3 text-sm has-[>svg]:grid-cols-[1rem_1fr] has-[>svg]:gap-x-3 [&>svg]:size-4 [&>svg]:translate-y-0.5',
	{
		variants: {
			variant: {
				info: 'bg-info-soft text-info',
				positive: 'bg-positive-soft text-positive',
				warning: 'bg-warning-soft text-warning',
				negative: 'bg-negative-soft text-negative',
				neutral: 'border bg-card text-foreground',
			},
		},
		defaultVariants: {
			variant: 'info',
		},
	},
)

function Alert({
	className,
	variant,
	...props
}: ComponentProps<'div'> & VariantProps<typeof alertVariants>) {
	return (
		<div
			data-slot="alert"
			role={variant === 'negative' ? 'alert' : 'status'}
			className={cn(alertVariants({ variant }), className)}
			{...props}
		/>
	)
}

function AlertTitle({ className, ...props }: ComponentProps<'div'>) {
	return (
		<div
			data-slot="alert-title"
			className={cn('col-start-2 font-medium', className)}
			{...props}
		/>
	)
}

function AlertDescription({ className, ...props }: ComponentProps<'div'>) {
	return (
		<div
			data-slot="alert-description"
			className={cn(
				'col-start-2 grid justify-items-start gap-2 text-foreground/80 [&_p]:leading-relaxed',
				className,
			)}
			{...props}
		/>
	)
}

export { Alert, AlertDescription, AlertTitle }
