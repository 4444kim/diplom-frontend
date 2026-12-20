import { cva, type VariantProps } from 'class-variance-authority'
import { Slot } from 'radix-ui'
import type { ComponentProps } from 'react'
import { cn } from '@/shared/lib/cn'

const buttonVariants = cva(
	"inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-colors duration-(--duration-fast) outline-none select-none disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
	{
		variants: {
			variant: {
				default:
					'bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-hover',
				secondary:
					'bg-secondary text-secondary-foreground hover:bg-secondary/70',
				outline:
					'border border-border-strong bg-card text-foreground hover:bg-muted',
				ghost: 'text-foreground hover:bg-muted',
				destructive:
					'bg-destructive text-destructive-foreground hover:bg-destructive/90',
				link: 'h-auto px-0 text-primary underline-offset-4 hover:underline',
			},
			size: {
				default: 'h-11 px-4 md:h-10',
				sm: 'h-9 gap-1.5 px-3',
				lg: 'h-12 px-6 text-base',
				icon: 'size-11 md:size-10',
				'icon-sm': 'size-9',
			},
		},
		defaultVariants: {
			variant: 'default',
			size: 'default',
		},
	},
)

type ButtonProps = ComponentProps<'button'> &
	VariantProps<typeof buttonVariants> & {
		asChild?: boolean
	}

function Button({
	className,
	variant,
	size,
	asChild = false,
	...props
}: ButtonProps) {
	const Component = asChild ? Slot.Root : 'button'
	return (
		<Component
			data-slot="button"
			className={cn(buttonVariants({ variant, size }), className)}
			{...props}
		/>
	)
}

export { Button, buttonVariants }
