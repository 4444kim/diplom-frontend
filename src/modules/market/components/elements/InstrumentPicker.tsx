import { SearchX } from 'lucide-react'
import { useState } from 'react'
import type { InstrumentResponse } from '@/shared/api/contract'
import { InstrumentAvatar } from '@/shared/components/elements/InstrumentAvatar'
import { SearchField } from '@/shared/components/elements/SearchField'
import { Change } from '@/shared/finance/Change'
import { Money } from '@/shared/finance/Money'
import { RiskLevel } from '@/shared/finance/RiskLevel'
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue'
import { cn } from '@/shared/lib/cn'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { defaultOrder, type InstrumentFilters } from '../../lib/filters'
import { useInstruments } from '../../queries/queries'

/** Поиск и выбор одного инструмента: для добавления в сценарий портфеля. */
export function InstrumentPicker({
	value,
	onChange,
	exclude = [],
}: {
	value: { ticker: string } | null
	onChange: (instrument: InstrumentResponse) => void
	exclude?: string[]
}) {
	const [query, setQuery] = useState('')
	const debounced = useDebouncedValue(query.trim())
	const filters: InstrumentFilters = {
		query: debounced,
		type: null,
		sector: null,
		risk: null,
		sort: 'ticker',
		order: defaultOrder.ticker,
		watchlist: false,
	}
	const instruments = useInstruments(filters)
	const items = (instruments.data?.data ?? []).filter(
		(item) => !exclude.includes(item.ticker),
	)

	return (
		<div className="flex flex-col gap-2">
			<SearchField
				value={query}
				onChange={setQuery}
				placeholder="Тикер или название"
				label="Поиск инструмента"
			/>
			<div
				role="listbox"
				aria-label="Инструменты"
				className="max-h-64 overflow-y-auto rounded-md border"
			>
				{instruments.isPending ? (
					<div className="flex flex-col gap-2 p-2">
						<Skeleton className="h-10" />
						<Skeleton className="h-10" />
						<Skeleton className="h-10" />
					</div>
				) : items.length === 0 ? (
					<p className="flex items-center gap-2 p-4 text-sm text-muted-foreground">
						<SearchX className="size-4" />
						Ничего не найдено
					</p>
				) : (
					items.map((item) => {
						const selected = value?.ticker === item.ticker
						return (
							<button
								key={item.ticker}
								type="button"
								role="option"
								aria-selected={selected}
								onClick={() => onChange(item)}
								className={cn(
									'flex w-full items-center gap-3 border-b px-3 py-2 text-left transition-colors last:border-b-0 hover:bg-muted',
									selected &&
										'bg-primary/10 shadow-[inset_3px_0_0_var(--primary)]',
								)}
							>
								<InstrumentAvatar
									ticker={item.ticker}
									className="size-8"
								/>
								<span className="flex min-w-0 flex-1 flex-col">
									<span className="text-sm font-medium">{item.ticker}</span>
									<span className="truncate text-xs text-muted-foreground">
										{item.name}
									</span>
								</span>
								<RiskLevel
									level={item.risk_level}
									className="hidden text-xs sm:inline-flex"
								/>
								<span className="flex flex-col items-end text-sm">
									<Money
										value={item.last_price_usd}
										currency="USD"
									/>
									<Change
										percent={item.change_1d_pct}
										hideIcon
										className="text-xs"
									/>
								</span>
							</button>
						)
					})
				)}
			</div>
		</div>
	)
}
