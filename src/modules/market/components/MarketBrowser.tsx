import {
	ArrowDown,
	ArrowUp,
	ArrowUpDown,
	ListChecks,
	SearchX,
	SlidersHorizontal,
	Star,
	X,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import type { InstrumentResponse } from '@/shared/api/contract'
import { Sparkline } from '@/shared/charts/Sparkline'
import { EmptyState } from '@/shared/components/elements/EmptyState'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import { InstrumentAvatar } from '@/shared/components/elements/InstrumentAvatar'
import { SearchField } from '@/shared/components/elements/SearchField'
import { Segmented } from '@/shared/components/elements/Segmented'
import { ListSkeleton } from '@/shared/components/elements/Skeletons'
import { Change } from '@/shared/finance/Change'
import { DataStamp } from '@/shared/finance/DataStamp'
import type { GlossaryTerm } from '@/shared/finance/glossary'
import { MetricHint } from '@/shared/finance/MetricHint'
import { Money } from '@/shared/finance/Money'
import { RiskLevel } from '@/shared/finance/RiskLevel'
import { formatPercent } from '@/shared/finance/format'
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue'
import { useSessionState } from '@/shared/hooks/useSessionState'
import { cn } from '@/shared/lib/cn'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Checkbox } from '@/shared/components/ui/checkbox'
import {
	activeFilterCount,
	defaultOrder,
	filtersFromSearch,
	riskLabels,
	typeLabels,
	type InstrumentFilters,
	type SortKey,
} from '../lib/filters'
import type { MarketSearch } from '../search'
import { useInstruments } from '../queries/queries'
import { WatchlistButton } from './elements/WatchlistButton'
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

/** Сколько инструментов можно передать в один анализ. */
const SELECTION_LIMIT = 10

export function MarketBrowser() {
	const search = useSearch({ from: '/_app/market/' })
	const navigate = useNavigate({ from: '/market/' })
	const urlFilters = filtersFromSearch(search)
	const query = useDebouncedValue(urlFilters.query.trim())
	const filters = { ...urlFilters, query }
	const [filtersOpen, setFiltersOpen] = useState(false)
	const [selectMode, setSelectMode] = useState(false)
	const [selected, setSelected] = useSessionState<string[]>(
		'market.selection',
		[],
	)
	const instruments = useInstruments(filters)
	const count = activeFilterCount(filters)

	const update = (patch: Partial<MarketSearch>) =>
		void navigate({
			search: (current) => ({ ...current, ...patch }),
			replace: true,
			resetScroll: false,
		})

	const sortBy = (key: SortKey) => {
		const order =
			filters.sort === key
				? filters.order === 'asc'
					? 'desc'
					: 'asc'
				: defaultOrder[key]
		update({
			sort: key === 'ticker' ? undefined : key,
			order: order === defaultOrder[key] ? undefined : order,
		})
	}

	const toggle = (ticker: string) =>
		setSelected((current) =>
			current.includes(ticker)
				? current.filter((item) => item !== ticker)
				: current.length >= SELECTION_LIMIT
					? current
					: [...current, ticker],
		)

	const items = instruments.data?.data ?? []
	const asOf = items[0]?.as_of
	const selecting = selectMode || selected.length > 0
	const resetAll = () =>
		update({
			q: undefined,
			type: undefined,
			sector: undefined,
			risk: undefined,
			sort: undefined,
			order: undefined,
		})

	return (
		<div className="flex flex-col gap-4">
			<div className="flex flex-col gap-3 lg:flex-row lg:items-center">
				<SearchField
					value={urlFilters.query}
					onChange={(value) => update({ q: value || undefined })}
					placeholder="Тикер или название"
					label="Поиск инструментов"
					className="lg:max-w-sm lg:flex-1"
				/>
				<div className="flex flex-wrap items-center gap-2 lg:ml-auto">
					<Segmented
						label="Раздел рынка"
						value={filters.watchlist ? 'watchlist' : 'all'}
						options={tabs}
						onChange={(tab) => update({ tab: tab === 'all' ? undefined : tab })}
					/>
					<Segmented
						label="Тип инструмента"
						value={filters.type ?? 'all'}
						options={typeOptions}
						onChange={(type) =>
							update({ type: type === 'all' ? undefined : type })
						}
					/>
					<Button
						variant="outline"
						className="relative"
						onClick={() => setFiltersOpen(true)}
					>
						<SlidersHorizontal />
						Фильтры
						{count > 0 && (
							<Badge className="ml-0.5 size-5 justify-center rounded-full p-0">
								{count}
							</Badge>
						)}
					</Button>
					<Button
						variant={selecting ? 'secondary' : 'outline'}
						aria-pressed={selecting}
						onClick={() => {
							if (selecting) setSelected([])
							setSelectMode(!selecting)
						}}
						className="md:hidden"
					>
						<ListChecks />
						{selecting ? 'Готово' : 'Выбрать'}
					</Button>
				</div>
			</div>

			<ActiveFilters
				filters={filters}
				onClear={(patch) => update(patch)}
			/>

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
								onClick={resetAll}
							>
								Сбросить фильтры
							</Button>
						}
					/>
				)
			) : (
				<>
					<ScreenerTable
						items={items}
						filters={filters}
						selected={selected}
						onToggle={toggle}
						onSort={sortBy}
						limitReached={selected.length >= SELECTION_LIMIT}
					/>
					<ScreenerList
						items={items}
						selecting={selecting}
						selected={selected}
						onToggle={toggle}
						limitReached={selected.length >= SELECTION_LIMIT}
					/>
					<DataStamp
						asOf={asOf}
						label="Цены в USD, закрытие на"
						isTest={items[0]?.is_test}
					/>
				</>
			)}

			{selected.length > 0 && (
				<SelectionBar
					selected={selected}
					onClear={() => {
						setSelected([])
						setSelectMode(false)
					}}
				/>
			)}

			{filtersOpen && (
				<FiltersSheet
					open={filtersOpen}
					onOpenChange={setFiltersOpen}
					filters={filters}
					onApply={({ sector, risk, sort }) =>
						update({
							sector: sector ?? undefined,
							risk: risk ?? undefined,
							sort: sort === 'ticker' ? undefined : sort,
							order: undefined,
						})
					}
				/>
			)}
		</div>
	)
}

function ActiveFilters({
	filters,
	onClear,
}: {
	filters: InstrumentFilters
	onClear: (patch: Partial<MarketSearch>) => void
}) {
	const chips = [
		filters.sector && {
			key: 'sector',
			label: filters.sector,
			patch: { sector: undefined },
		},
		filters.risk && {
			key: 'risk',
			label: `Риск: ${riskLabels[filters.risk].toLowerCase()}`,
			patch: { risk: undefined },
		},
	].filter(Boolean) as {
		key: string
		label: string
		patch: Partial<MarketSearch>
	}[]
	if (!chips.length) return null
	return (
		<ul
			className="flex flex-wrap gap-2"
			aria-label="Активные фильтры"
		>
			{chips.map((chip) => (
				<li key={chip.key}>
					<button
						type="button"
						onClick={() => onClear(chip.patch)}
						className="inline-flex h-8 items-center gap-1.5 rounded-full border bg-muted px-3 text-sm transition-colors hover:border-border-strong"
						aria-label={`Убрать фильтр «${chip.label}»`}
					>
						{chip.label}
						<X className="size-3.5 text-muted-foreground" />
					</button>
				</li>
			))}
		</ul>
	)
}

interface SortHeaderProps {
	label: ReactNode
	hint?: GlossaryTerm
	sortKey: SortKey
	filters: InstrumentFilters
	onSort: (key: SortKey) => void
	className?: string
}

function SortHeader({
	label,
	hint,
	sortKey,
	filters,
	onSort,
	className,
}: SortHeaderProps) {
	const active = filters.sort === sortKey
	const Icon = !active
		? ArrowUpDown
		: filters.order === 'asc'
			? ArrowUp
			: ArrowDown
	return (
		<th
			scope="col"
			aria-sort={
				active ? (filters.order === 'asc' ? 'ascending' : 'descending') : 'none'
			}
			className={cn('px-3 py-2 font-normal', className)}
		>
			<span className="inline-flex items-center gap-1.5">
				<button
					type="button"
					onClick={() => onSort(sortKey)}
					className={cn(
						'inline-flex items-center gap-1 rounded-sm transition-colors hover:text-foreground',
						active && 'text-foreground',
					)}
				>
					{label}
					<Icon
						aria-hidden
						className={cn('size-3.5', !active && 'opacity-50')}
					/>
				</button>
				{hint && <MetricHint term={hint} />}
			</span>
		</th>
	)
}

interface ScreenerProps {
	items: InstrumentResponse[]
	selected: string[]
	onToggle: (ticker: string) => void
	limitReached: boolean
}

function ScreenerTable({
	items,
	filters,
	selected,
	onToggle,
	onSort,
	limitReached,
}: ScreenerProps & {
	filters: InstrumentFilters
	onSort: (key: SortKey) => void
}) {
	return (
		<div className="hidden overflow-hidden rounded-lg border bg-card md:block">
			<table className="w-full text-sm">
				<caption className="sr-only">
					Инструменты рынка. Заголовки колонок сортируют список.
				</caption>
				<thead className="border-b text-left text-xs text-muted-foreground">
					<tr>
						<th
							scope="col"
							className="w-10 py-2 pl-4"
						>
							<span className="sr-only">Выбор для анализа</span>
						</th>
						<SortHeader
							label="Инструмент"
							sortKey="ticker"
							filters={filters}
							onSort={onSort}
						/>
						<SortHeader
							label="Цена"
							sortKey="price"
							filters={filters}
							onSort={onSort}
							className="text-right"
						/>
						<SortHeader
							label="За день"
							sortKey="change"
							filters={filters}
							onSort={onSort}
							className="text-right"
						/>
						<SortHeader
							label="За год"
							sortKey="return_1y"
							filters={filters}
							onSort={onSort}
							className="text-right"
						/>
						<SortHeader
							label="Волатильность"
							hint="volatility"
							sortKey="volatility"
							filters={filters}
							onSort={onSort}
							className="text-right"
						/>
						<th
							scope="col"
							className="px-3 py-2 font-normal"
						>
							Риск
						</th>
						<th
							scope="col"
							className="hidden px-3 py-2 font-normal lg:table-cell"
						>
							30 дней
						</th>
						<th
							scope="col"
							className="w-12 py-2 pr-2"
						>
							<span className="sr-only">Избранное</span>
						</th>
					</tr>
				</thead>
				<tbody className="divide-y">
					{items.map((item) => {
						const checked = selected.includes(item.ticker)
						return (
							<tr
								key={item.ticker}
								className={cn(
									'group transition-colors hover:bg-muted/60',
									checked && 'bg-primary/5',
								)}
							>
								<td className="py-2 pl-4">
									<Checkbox
										checked={checked}
										disabled={!checked && limitReached}
										onCheckedChange={() => onToggle(item.ticker)}
										aria-label={`Выбрать ${item.ticker} для анализа`}
									/>
								</td>
								<td className="px-3 py-2">
									<Link
										to="/market/$ticker"
										params={{ ticker: item.ticker }}
										className="flex items-center gap-3"
									>
										<InstrumentAvatar
											ticker={item.ticker}
											className="size-8"
										/>
										<span className="flex min-w-0 flex-col">
											<span className="flex items-center gap-2 font-medium group-hover:text-primary">
												{item.ticker}
												<span className="text-xs font-normal text-subtle-foreground">
													{typeLabels[item.type]}
												</span>
											</span>
											<span className="max-w-64 truncate text-xs text-muted-foreground">
												{item.name}
											</span>
										</span>
									</Link>
								</td>
								<td className="px-3 py-2 text-right">
									<Money
										value={item.last_price_usd}
										currency="USD"
										className="font-medium"
									/>
								</td>
								<td className="px-3 py-2 text-right">
									<Change
										percent={item.change_1d_pct}
										hideIcon
									/>
								</td>
								<td className="px-3 py-2 text-right">
									<Change
										percent={item.return_1y_pct}
										hideIcon
									/>
								</td>
								<td className="px-3 py-2 text-right tabular">
									{formatPercent(item.volatility_1y_pct)}
								</td>
								<td className="px-3 py-2">
									<RiskLevel level={item.risk_level} />
								</td>
								<td className="hidden px-3 py-2 lg:table-cell">
									<Sparkline
										values={item.spark}
										label={`Цена ${item.ticker} за 30 дней`}
									/>
								</td>
								<td className="py-2 pr-2">
									<WatchlistButton
										ticker={item.ticker}
										inWatchlist={item.in_watchlist}
									/>
								</td>
							</tr>
						)
					})}
				</tbody>
			</table>
		</div>
	)
}

function ScreenerList({
	items,
	selecting,
	selected,
	onToggle,
	limitReached,
}: ScreenerProps & { selecting: boolean }) {
	return (
		<ul className="flex flex-col divide-y overflow-hidden rounded-lg border bg-card md:hidden">
			{items.map((item) => {
				const checked = selected.includes(item.ticker)
				return (
					<li
						key={item.ticker}
						className={cn(
							'flex items-center gap-1 pr-1 transition-colors active:bg-muted',
							checked && 'bg-primary/5',
						)}
					>
						{selecting && (
							<span className="flex h-full items-center pl-3">
								<Checkbox
									checked={checked}
									disabled={!checked && limitReached}
									onCheckedChange={() => onToggle(item.ticker)}
									aria-label={`Выбрать ${item.ticker} для анализа`}
									className="size-5"
								/>
							</span>
						)}
						<Link
							to="/market/$ticker"
							params={{ ticker: item.ticker }}
							className="flex min-w-0 flex-1 items-center gap-3 py-3 pl-3"
						>
							<InstrumentAvatar ticker={item.ticker} />
							<span className="flex min-w-0 flex-1 flex-col">
								<span className="flex items-center gap-2 font-medium">
									{item.ticker}
									<span className="text-xs font-normal text-subtle-foreground">
										{typeLabels[item.type]}
									</span>
								</span>
								<span className="truncate text-sm text-muted-foreground">
									{item.name}
								</span>
							</span>
							<Sparkline
								values={item.spark}
								label={`Цена ${item.ticker} за 30 дней`}
								className="hidden w-16 min-[420px]:block"
							/>
							<span className="flex flex-col items-end gap-0.5">
								<Money
									value={item.last_price_usd}
									currency="USD"
									className="font-medium"
								/>
								<Change
									percent={item.change_1d_pct}
									hideIcon
									className="text-sm"
								/>
							</span>
						</Link>
						<WatchlistButton
							ticker={item.ticker}
							inWatchlist={item.in_watchlist}
						/>
					</li>
				)
			})}
		</ul>
	)
}

function SelectionBar({
	selected,
	onClear,
}: {
	selected: string[]
	onClear: () => void
}) {
	return (
		<div
			role="region"
			aria-label="Выбранные инструменты"
			className="sticky bottom-[calc(var(--nav-bottom-height)+var(--safe-bottom)+0.75rem)] z-30 flex animate-in flex-col gap-3 rounded-lg border border-primary/40 bg-popover p-3 shadow-lg shadow-black/40 fade-in-0 slide-in-from-bottom-2 sm:flex-row sm:items-center md:bottom-4"
		>
			<p className="min-w-0 flex-1 text-sm">
				<span className="font-medium">Выбрано: {selected.length}</span>{' '}
				<span className="text-muted-foreground">
					{selected.join(', ')}
					{selected.length >= SELECTION_LIMIT &&
						`. Это максимум для одного анализа.`}
				</span>
			</p>
			<div className="flex gap-2 *:flex-1 sm:*:flex-none">
				<Button
					variant="outline"
					onClick={onClear}
				>
					Сбросить
				</Button>
				<Button asChild>
					<Link
						to="/analysis"
						search={{ include: selected.join(',') }}
					>
						Анализировать выбранные
					</Link>
				</Button>
			</div>
		</div>
	)
}
