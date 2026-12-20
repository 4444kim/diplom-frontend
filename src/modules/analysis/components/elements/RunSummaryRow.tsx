import { ChevronRight } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import type { RunSummaryResponse } from '@/shared/api/contract'
import {
	formatDate,
	formatKzt,
	formatMonths,
	formatPercent,
	formatRange,
} from '@/shared/finance/format'
import { RunStatusBadge } from './RunStatusBadge'

export function RunSummaryRow({ run }: { run: RunSummaryResponse }) {
	return (
		<li>
			<Link
				to="/analysis/$runId"
				params={{ runId: run.id }}
				className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-muted"
			>
				<span className="flex min-w-0 flex-1 flex-col gap-1.5">
					<span className="flex flex-wrap items-center gap-2">
						<span className="font-medium">{formatDate(run.created_at)}</span>
						<RunStatusBadge status={run.status} />
					</span>
					<span className="text-sm text-muted-foreground">
						{formatKzt(run.capital_kzt)} · {formatMonths(run.horizon_months)} ·
						лимит {formatPercent(run.max_loss_pct, { fractionDigits: 0 })}
					</span>
				</span>
				{run.expected_return_pct && (
					<span className="hidden flex-col items-end text-sm sm:flex">
						<span className="tabular">
							{formatRange(
								run.expected_return_pct.low,
								run.expected_return_pct.high,
							)}
						</span>
						<span className="text-xs text-muted-foreground">
							ожидаемая доходность
						</span>
					</span>
				)}
				<ChevronRight
					aria-hidden
					className="size-4 shrink-0 text-subtle-foreground"
				/>
			</Link>
		</li>
	)
}
