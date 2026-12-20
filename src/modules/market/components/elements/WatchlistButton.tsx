import { Star } from 'lucide-react'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/components/ui/button'
import { useToggleWatchlist } from '../../queries/mutations'

interface WatchlistButtonProps {
	ticker: string
	inWatchlist: boolean
	withLabel?: boolean
}

export function WatchlistButton({
	ticker,
	inWatchlist,
	withLabel,
}: WatchlistButtonProps) {
	const toggle = useToggleWatchlist()
	const label = inWatchlist ? 'Убрать из избранного' : 'Добавить в избранное'
	return (
		<Button
			variant={withLabel ? 'outline' : 'ghost'}
			size={withLabel ? 'default' : 'icon'}
			aria-label={withLabel ? undefined : `${label}: ${ticker}`}
			aria-pressed={inWatchlist}
			onClick={(event) => {
				event.preventDefault()
				event.stopPropagation()
				toggle.mutate({ ticker, inWatchlist })
			}}
		>
			<Star
				data-icon={withLabel ? 'inline-start' : undefined}
				className={cn(inWatchlist && 'fill-warning text-warning')}
			/>
			{withLabel && (inWatchlist ? 'В избранном' : 'В избранное')}
		</Button>
	)
}
