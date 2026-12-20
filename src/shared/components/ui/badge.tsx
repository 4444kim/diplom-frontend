import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'
import { cn } from '@/shared/lib/cn'

const badgeVariants = cva(
	'inline-flex w-fit shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap [&>svg]:size-3 [&>svg]:shrink-0',
	{
		variants: {
			variant: {
				neutral: 'bg-muted text-muted-foreground',
				info: 'bg-info-soft text-info',
				positive: 'bg-positive-soft text-positive',
				warning: 'bg-warning-soft text-warning',
				negative: 'bg-negative-soft text-negative',
				outline: 'border border-border text-muted-foreground',
				estimate: 'bg-estimate-soft text-estimate',
				deposit: 'bg-deposit-soft text-deposit',
			},
		},
		defaultVariants: {
			variant: 'neutral',
		},
	},
)

type BadgeProps = ComponentProps<'span'> & VariantProps<typeof badgeVariants>

function Badge({ className, variant, ...props }: BadgeProps) {
	return (
		<span
			data-slot="badge"
			className={cn(badgeVariants({ variant }), className)}
			{...props}
		/>
	)
}

export { Badge, badgeVariants }
export type BadgeVariant = NonNullable<BadgeProps['variant']>
