import { Link } from '@tanstack/react-router'
import type { InstrumentResponse } from '@/shared/api/contract'
import { InstrumentAvatar } from '@/shared/components/elements/InstrumentAvatar'
import { Change } from '@/shared/finance/Change'
import { Money } from '@/shared/finance/Money'
import { typeLabels } from '../../lib/filters'
import { WatchlistButton } from './WatchlistButton'

export function InstrumentRow({
	instrument,
}: {
	instrument: InstrumentResponse
}) {
	return (
		<li className="flex items-center gap-1 pr-2 transition-colors hover:bg-muted">
			<Link
				to="/market/$ticker"
				params={{ ticker: instrument.ticker }}
				className="flex min-w-0 flex-1 items-center gap-3 py-3 pl-4"
			>
				<InstrumentAvatar ticker={instrument.ticker} />
				<span className="flex min-w-0 flex-1 flex-col">
					<span className="flex items-center gap-2 font-medium">
						{instrument.ticker}
						<span className="text-xs font-normal text-subtle-foreground">
							{typeLabels[instrument.type]}
						</span>
					</span>
					<span className="truncate text-sm text-muted-foreground">
						{instrument.name}
					</span>
				</span>
				<span className="flex flex-col items-end gap-0.5">
					<Money
						value={instrument.last_price_usd}
						currency="USD"
						className="font-medium"
					/>
					<Change
						percent={instrument.change_1d_pct}
						hideIcon
						className="text-sm"
					/>
				</span>
			</Link>
			<WatchlistButton
				ticker={instrument.ticker}
				inWatchlist={instrument.in_watchlist}
			/>
		</li>
	)
}
