import { Link } from '@tanstack/react-router'
import { Ellipsis, RotateCcw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { InstrumentAvatar } from '@/shared/components/elements/InstrumentAvatar'
import { NumberInput } from '@/shared/components/elements/NumberInput'
import { formatKzt, formatShare } from '@/shared/finance/format'
import { cn } from '@/shared/lib/cn'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'
import {
	baseTotal,
	cashOf,
	weightOf,
	type DraftPosition,
	type ScenarioDraft,
} from '../../lib/scenario'

const EPS = 0.5

function kindOf(item: DraftPosition) {
	if (item.baseAmount <= EPS && item.amount > EPS)
		return { label: 'Новая', variant: 'info' as const }
	if (item.baseAmount > EPS && item.amount <= EPS)
		return { label: 'Исключена', variant: 'negative' as const }
	if (item.amount - item.baseAmount > EPS)
		return { label: 'Больше', variant: 'positive' as const }
	if (item.baseAmount - item.amount > EPS)
		return { label: 'Меньше', variant: 'warning' as const }
	return null
}

/**
 * Ввод доли в процентах: правится как текст, применяется по Enter или при уходе с поля.
 * Снаружи передаётся key от значения, чтобы поле сбрасывалось после пересчёта.
 */
function WeightInput({
	value,
	onCommit,
	label,
	disabled,
}: {
	value: number
	onCommit: (value: number) => void
	label: string
	disabled?: boolean
}) {
	const shown = (value * 100).toFixed(1).replace('.', ',')
	const [text, setText] = useState(shown)
	const commit = () => {
		const parsed = Number(text.replace(',', '.').replace(/[^\d.]/g, ''))
		if (!Number.isFinite(parsed) || text.trim() === '') return setText(shown)
		const next = Math.min(Math.max(parsed, 0), 100)
		if (Math.abs(next - value * 100) >= 0.05) onCommit(next)
		else setText(shown)
	}
	return (
		<span className="relative inline-flex w-24">
			<input
				inputMode="decimal"
				aria-label={label}
				disabled={disabled}
				value={text}
				onChange={(event) => setText(event.target.value)}
				onBlur={commit}
				onKeyDown={(event) => {
					if (event.key === 'Enter') {
						event.preventDefault()
						commit()
					}
					if (event.key === 'Escape') setText(shown)
				}}
				className="h-9 w-full rounded-md border border-input bg-background pr-7 pl-2 text-right tabular text-sm transition-colors outline-none focus-visible:border-ring disabled:opacity-50"
			/>
			<span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-xs text-muted-foreground">
				%
			</span>
		</span>
	)
}

interface ScenarioTableProps {
	draft: ScenarioDraft
	onWeight: (ticker: string, weightPct: number) => void
	onRemove: (ticker: string) => void
	onRestore: (ticker: string) => void
	onExtraCapital: (value: number) => void
}

export function ScenarioTable({
	draft,
	onWeight,
	onRemove,
	onRestore,
	onExtraCapital,
}: ScenarioTableProps) {
	const before = baseTotal(draft)
	const cash = cashOf(draft)
	return (
		<div className="overflow-hidden rounded-lg border bg-card">
			<table className="w-full text-sm">
				<caption className="sr-only">
					Состав сценария: доля до изменения, новая доля и сумма
				</caption>
				<thead className="border-b text-left text-xs text-muted-foreground">
					<tr>
						<th
							scope="col"
							className="py-2 pl-4 font-normal"
						>
							Актив
						</th>
						<th
							scope="col"
							className="hidden px-2 py-2 text-right font-normal sm:table-cell"
						>
							Было
						</th>
						<th
							scope="col"
							className="px-2 py-2 text-right font-normal"
						>
							Станет
						</th>
						<th
							scope="col"
							className="hidden px-2 py-2 text-right font-normal md:table-cell"
						>
							Сумма
						</th>
						<th
							scope="col"
							className="w-12 py-2 pr-2"
						>
							<span className="sr-only">Действия</span>
						</th>
					</tr>
				</thead>
				<tbody className="divide-y">
					{draft.positions.map((item) => {
						const kind = kindOf(item)
						const removed = item.baseAmount > EPS && item.amount <= EPS
						return (
							<tr
								key={item.ticker}
								className={cn(
									'transition-colors duration-(--duration-base)',
									kind && 'bg-primary/[0.03]',
									removed && 'bg-negative/[0.04]',
								)}
							>
								<td className="py-2.5 pl-4">
									<span className="flex items-center gap-3">
										<InstrumentAvatar
											ticker={item.ticker}
											className={cn('size-8', removed && 'opacity-40')}
										/>
										<span className="flex min-w-0 flex-col">
											<span className="flex items-center gap-2 font-medium">
												<span
													className={cn(
														removed && 'text-muted-foreground line-through',
													)}
												>
													{item.ticker}
												</span>
												{kind && (
													<Badge variant={kind.variant}>{kind.label}</Badge>
												)}
											</span>
											<span className="block max-w-32 truncate text-xs text-muted-foreground sm:max-w-48">
												{item.name}
											</span>
										</span>
									</span>
								</td>
								<td className="hidden px-2 py-2.5 text-right tabular text-muted-foreground sm:table-cell">
									{formatShare(before ? item.baseAmount / before : 0)}
								</td>
								<td className="px-2 py-2.5 text-right">
									<WeightInput
										key={weightOf(draft, item.amount).toFixed(4)}
										value={weightOf(draft, item.amount)}
										onCommit={(value) => onWeight(item.ticker, value)}
										label={`Новая доля ${item.ticker}, процентов`}
									/>
								</td>
								<td className="hidden px-2 py-2.5 text-right tabular md:table-cell">
									{formatKzt(item.amount)}
								</td>
								<td className="py-2.5 pr-2">
									<DropdownMenu>
										<DropdownMenuTrigger asChild>
											<Button
												variant="ghost"
												size="icon-sm"
												aria-label={`Действия с ${item.ticker}`}
											>
												<Ellipsis />
											</Button>
										</DropdownMenuTrigger>
										<DropdownMenuContent align="end">
											{removed ? (
												<DropdownMenuItem
													onSelect={() => onRestore(item.ticker)}
												>
													<RotateCcw />
													Вернуть позицию
												</DropdownMenuItem>
											) : (
												<DropdownMenuItem
													onSelect={() => onRemove(item.ticker)}
												>
													<Trash2 />
													Исключить из сценария
												</DropdownMenuItem>
											)}
											{kind && !removed && item.baseAmount > EPS && (
												<DropdownMenuItem
													onSelect={() => onRestore(item.ticker)}
												>
													<RotateCcw />
													Вернуть исходную долю
												</DropdownMenuItem>
											)}
											<DropdownMenuItem asChild>
												<Link
													to="/market/$ticker"
													params={{ ticker: item.ticker }}
												>
													Открыть актив
												</Link>
											</DropdownMenuItem>
										</DropdownMenuContent>
									</DropdownMenu>
								</td>
							</tr>
						)
					})}
				</tbody>
				<tfoot className="border-t text-sm">
					<tr>
						<th
							scope="row"
							className="py-2.5 pl-4 text-left font-normal"
						>
							<span className="flex flex-col">
								Свободные средства
								<span className="text-xs text-muted-foreground">
									без риска и без дохода
								</span>
							</span>
						</th>
						<td className="hidden px-2 py-2.5 text-right tabular text-muted-foreground sm:table-cell">
							{formatShare(before ? draft.baseCash / before : 0)}
						</td>
						<td
							className={cn(
								'px-2 py-2.5 text-right tabular',
								cash < -EPS && 'font-medium text-negative',
							)}
						>
							{formatShare(weightOf(draft, cash))}
						</td>
						<td
							className={cn(
								'hidden px-2 py-2.5 text-right tabular md:table-cell',
								cash < -EPS && 'font-medium text-negative',
							)}
						>
							{formatKzt(cash)}
						</td>
						<td />
					</tr>
					<tr className="border-t">
						<th
							scope="row"
							className="py-2.5 pl-4 text-left font-normal"
						>
							<label
								htmlFor="extra-capital"
								className="flex flex-col"
							>
								Дополнительный капитал
								<span className="text-xs text-muted-foreground">
									новые деньги в портфель
								</span>
							</label>
						</th>
						<td
							colSpan={3}
							className="px-2 py-2.5"
						>
							<div className="ml-auto max-w-48">
								<NumberInput
									id="extra-capital"
									value={draft.extraCapital || null}
									onChange={(value) => onExtraCapital(value ?? 0)}
									unit="₸"
									placeholder="0"
								/>
							</div>
						</td>
						<td />
					</tr>
				</tfoot>
			</table>
		</div>
	)
}
