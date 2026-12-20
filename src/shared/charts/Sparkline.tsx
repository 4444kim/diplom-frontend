import { cn } from '@/shared/lib/cn'

/** Мини-график без осей: направление цены за короткий период. Цвет дублируется подписью рядом. */
export function Sparkline({
	values,
	className,
	label,
}: {
	values: number[]
	className?: string
	label: string
}) {
	if (values.length < 2) return null
	const min = Math.min(...values)
	const max = Math.max(...values)
	const span = max - min || 1
	const width = 96
	const height = 28
	const step = width / (values.length - 1)
	const path = values
		.map((value, index) => {
			const x = index * step
			const y = height - 2 - ((value - min) / span) * (height - 4)
			return `${index ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`
		})
		.join(' ')
	const rising = (values[values.length - 1] ?? 0) >= (values[0] ?? 0)
	return (
		<svg
			role="img"
			aria-label={label}
			viewBox={`0 0 ${width} ${height}`}
			preserveAspectRatio="none"
			className={cn('h-7 w-24', className)}
		>
			<path
				d={path}
				fill="none"
				strokeWidth="1.5"
				vectorEffect="non-scaling-stroke"
				strokeLinejoin="round"
				className={rising ? 'stroke-positive' : 'stroke-negative'}
			/>
		</svg>
	)
}
