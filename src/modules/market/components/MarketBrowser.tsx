import { SearchX, SlidersHorizontal, Star } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { EmptyState } from '@/shared/components/elements/EmptyState'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import { ListSkeleton } from '@/shared/components/elements/Skeletons'
import { Segmented } from '@/shared/components/elements/Segmented'
import { DataStamp } from '@/shared/finance/DataStamp'
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { SearchField } from '@/shared/components/elements/SearchField'
import { activeFilterCount, filtersFromSearch } from '../lib/filters'
import type { MarketSearch } from '../search'
import { useInstruments } from '../queries/queries'
import { InstrumentRow } from './elements/InstrumentRow'
import { FiltersSheet } from './FiltersSheet'

const tabs = [
	{ value: 'all', label: 'Все' },
	{ value: 'watchlist', label: 'Избранное' },
] as const

const typeOptions = [
	{ value: 'all', label: 'Все типы' },
	{ value: 'STOCK', label: 'Акции' },
	{ value: 'ETF', label: 'ETF' },
] as const

export function MarketBrowser() {
	const search = useSearch({ from: '/_app/market/' })
	const navigate = useNavigate({ from: '/market/' })
	const urlFilters = filtersFromSearch(search)
	const query = useDebouncedValue(urlFilters.query.trim())
	const filters = { ...urlFilters, query }
	const [filtersOpen, setFiltersOpen] = useState(false)
	const instruments = useInstruments(filters)
	const count = activeFilterCount(filters)

	const update = (patch: Partial<MarketSearch>) =>
		void navigate({
			search: (current) => ({ ...current, ...patch }),
			replace: true,
		})

	const items = instruments.data?.data ?? []
	const asOf = items[0]?.as_of

	return (
		<div className="flex flex-col gap-4">
			<SearchField
				value={urlFilters.query}
				onChange={(value) => update({ q: value || undefined })}
				placeholder="Тикер или название"
				label="Поиск инструментов"
			/>
			<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
				<Segmented
					label="Раздел рынка"
					value={filters.watchlist ? 'watchlist' : 'all'}
					options={tabs}
					onChange={(tab) => update({ tab: tab === 'all' ? undefined : tab })}
				/>
				<div className="flex items-center gap-2">
					<Segmented
						label="Тип инструмента"
						value={filters.type ?? 'all'}
						options={typeOptions}
						onChange={(type) =>
							update({ type: type === 'all' ? undefined : type })
						}
						className="flex-1"
					/>
					<Button
						variant="outline"
						size="icon"
						aria-label="Фильтры"
						className="relative shrink-0"
						onClick={() => setFiltersOpen(true)}
					>
						<SlidersHorizontal />
						{count > 0 && (
							<Badge className="absolute -top-1.5 -right-1.5 size-5 justify-center rounded-full p-0">
								{count}
							</Badge>
						)}
					</Button>
				</div>
			</div>

			{instruments.isPending ? (
				<ListSkeleton rows={8} />
			) : instruments.isError ? (
				<ErrorState
					error={instruments.error}
					onRetry={() => void instruments.refetch()}
				/>
			) : items.length === 0 ? (
				filters.watchlist && !filters.query ? (
					<EmptyState
						icon={Star}
						title="В избранном пока пусто"
						description="Отмечайте звёздочкой инструменты, за которыми хотите следить. Избранное — это не портфель и не покупка."
						action={
							<Button
								variant="outline"
								onClick={() => update({ tab: undefined })}
							>
								Перейти ко всем инструментам
							</Button>
						}
					/>
				) : (
					<EmptyState
						icon={SearchX}
						title="Ничего не найдено"
						description="Попробуйте другой тикер или сбросьте фильтры."
						action={
							<Button
								variant="outline"
								onClick={() => {
									update({
										q: undefined,
										type: undefined,
										sector: undefined,
										sort: undefined,
									})
								}}
							>
								Сбросить фильтры
							</Button>
						}
					/>
				)
			) : (
				<>
					<ul className="flex flex-col divide-y overflow-hidden rounded-lg border bg-card">
						{items.map((instrument) => (
							<InstrumentRow
								key={instrument.ticker}
								instrument={instrument}
							/>
						))}
					</ul>
					<DataStamp
						asOf={asOf}
						label="Цены в USD, закрытие на"
						isTest={items[0]?.is_test}
					/>
				</>
			)}

			{filtersOpen && (
				<FiltersSheet
					open={filtersOpen}
					onOpenChange={setFiltersOpen}
					filters={filters}
					onApply={({ sector, sort }) =>
						update({
							sector: sector ?? undefined,
							sort: sort === 'ticker' ? undefined : sort,
						})
					}
				/>
			)}
		</div>
	)
}
