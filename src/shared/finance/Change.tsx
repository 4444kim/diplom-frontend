import { cva } from 'class-variance-authority'
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import { cn } from '@/shared/lib/cn'
import { formatKzt, formatPercent, trendOf } from './format'

const changeVariants = cva(
	'inline-flex items-center gap-0.5 tabular font-medium whitespace-nowrap',
	{
		variants: {
			trend: {
				positive: 'text-positive',
				negative: 'text-negative',
				neutral: 'text-muted-foreground',
			},
		},
	},
)

const icons = {
	positive: ArrowUpRight,
	negative: ArrowDownRight,
	neutral: Minus,
}

const labels = {
	positive: 'рост',
	negative: 'снижение',
	neutral: 'без изменений',
}

interface ChangeProps {
	percent?: number | null
	amountKzt?: string | number | null
	className?: string
	hideIcon?: boolean
}

export function Change({
	percent,
	amountKzt,
	className,
	hideIcon,
}: ChangeProps) {
	const trend = trendOf(percent ?? amountKzt)
	const Icon = icons[trend]
	const parts = [
		amountKzt !== undefined && amountKzt !== null
			? formatKzt(amountKzt, { signed: true })
			: null,
		percent !== undefined && percent !== null
			? formatPercent(percent, { signed: true, fractionDigits: 2 })
			: null,
	].filter(Boolean)
	return (
		<span className={cn(changeVariants({ trend }), className)}>
			{!hideIcon && (
				<Icon
					aria-hidden
					className="size-4 shrink-0"
				/>
			)}
			<span className="sr-only">{labels[trend]}</span>
			{parts.join(' · ')}
		</span>
	)
}
