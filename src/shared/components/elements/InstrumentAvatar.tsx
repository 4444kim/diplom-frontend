import { cn } from '@/shared/lib/cn'

const palette = [
	'bg-chart-1 text-primary-foreground',
	'bg-chart-2 text-primary-foreground',
	'bg-chart-4 text-primary-foreground',
	'bg-chart-5 text-primary-foreground',
	'bg-secondary text-secondary-foreground',
]

function tone(ticker: string) {
	let hash = 0
	for (const char of ticker) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
	return palette[hash % palette.length]
}

export function InstrumentAvatar({
	ticker,
	className,
}: {
	ticker: string
	className?: string
}) {
	return (
		<span
			aria-hidden
			className={cn(
				'flex size-10 shrink-0 items-center justify-center rounded-full text-[0.6875rem] font-semibold tracking-tight',
				tone(ticker),
				className,
			)}
		>
			{ticker.slice(0, 4)}
		</span>
	)
}
