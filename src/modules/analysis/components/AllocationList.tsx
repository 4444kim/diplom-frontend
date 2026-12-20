import { ChevronRight } from 'lucide-react'
import type { AllocationItemResponse } from '@/shared/api/contract'
import { allocationColor } from '@/shared/components/elements/AllocationBar'
import { InstrumentAvatar } from '@/shared/components/elements/InstrumentAvatar'
import { formatKzt, formatShare } from '@/shared/finance/format'
import { cn } from '@/shared/lib/cn'

interface AllocationListProps {
	items: AllocationItemResponse[]
	onSelect: (item: AllocationItemResponse) => void
}

export function AllocationList({ items, onSelect }: AllocationListProps) {
	return (
		<ul className="flex flex-col divide-y overflow-hidden rounded-lg border bg-card">
			{items.map((item, index) => (
				<li key={item.ticker}>
					<button
						type="button"
						onClick={() => onSelect(item)}
						className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted"
					>
						<span
							className={cn(
								'h-10 w-1 shrink-0 rounded-full',
								allocationColor(index),
							)}
						/>
						<InstrumentAvatar ticker={item.ticker} />
						<span className="flex min-w-0 flex-1 flex-col">
							<span className="font-medium">{item.ticker}</span>
							<span className="truncate text-sm text-muted-foreground">
								{item.name}
							</span>
						</span>
						<span className="flex flex-col items-end">
							<span className="tabular font-medium">
								{formatShare(item.weight)}
							</span>
							<span className="tabular text-sm text-muted-foreground">
								{formatKzt(item.amount_kzt)}
							</span>
						</span>
						<ChevronRight
							aria-hidden
							className="size-4 shrink-0 text-subtle-foreground"
						/>
					</button>
				</li>
			))}
		</ul>
	)
}
