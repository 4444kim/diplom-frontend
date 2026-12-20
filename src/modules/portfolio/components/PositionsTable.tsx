import { Link } from '@tanstack/react-router'
import type { PositionResponse } from '@/shared/api/contract'
import { InstrumentAvatar } from '@/shared/components/elements/InstrumentAvatar'
import { Change } from '@/shared/finance/Change'
import { Money } from '@/shared/finance/Money'
import { formatNumber, formatShare } from '@/shared/finance/format'

export function PositionsTable({
	positions,
}: {
	positions: PositionResponse[]
}) {
	return (
		<div className="overflow-hidden rounded-lg border bg-card">
			<div className="hidden grid-cols-[1fr_6rem_7rem_8rem_8rem] gap-3 border-b px-4 py-2.5 text-xs text-muted-foreground md:grid">
				<span>Инструмент</span>
				<span className="text-right">Доля</span>
				<span className="text-right">Цена, USD</span>
				<span className="text-right">Стоимость</span>
				<span className="text-right">Результат</span>
			</div>
			<ul className="divide-y">
				{positions.map((position) => (
					<li key={position.ticker}>
						<Link
							to="/market/$ticker"
							params={{ ticker: position.ticker }}
							className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 px-4 py-3 transition-colors hover:bg-muted md:grid-cols-[1fr_6rem_7rem_8rem_8rem]"
						>
							<span className="flex min-w-0 items-center gap-3">
								<InstrumentAvatar ticker={position.ticker} />
								<span className="flex min-w-0 flex-col">
									<span className="font-medium">{position.ticker}</span>
									<span className="truncate text-sm text-muted-foreground">
										{formatNumber(position.quantity, 4)} шт. · {position.name}
									</span>
								</span>
							</span>
							<span className="hidden text-right tabular md:block">
								{formatShare(position.current_weight)}
								<span className="block text-xs text-muted-foreground">
									цель {formatShare(position.target_weight)}
								</span>
							</span>
							<Money
								value={position.last_price_usd}
								currency="USD"
								className="hidden text-right md:block"
							/>
							<span className="flex flex-col items-end">
								<Money
									value={position.value_kzt}
									className="font-medium"
								/>
								<span className="tabular text-xs text-muted-foreground md:hidden">
									{formatShare(position.current_weight)}
								</span>
							</span>
							<span className="col-span-2 flex justify-end text-sm md:col-span-1">
								<Change
									percent={position.pnl_pct}
									amountKzt={position.pnl_kzt}
									hideIcon
								/>
							</span>
						</Link>
					</li>
				))}
			</ul>
		</div>
	)
}
