import { Link } from '@tanstack/react-router'
import type { PortfolioSummaryResponse } from '@/shared/api/contract'
import { Change } from '@/shared/finance/Change'
import { Money } from '@/shared/finance/Money'
import { plural } from '@/shared/finance/format'
import { Badge } from '@/shared/components/ui/badge'
import { ObservationBadge } from './ObservationBadge'

export function PortfolioCard({
	portfolio,
}: {
	portfolio: PortfolioSummaryResponse
}) {
	const { valuation } = portfolio
	return (
		<li>
			<Link
				to="/portfolios/$portfolioId"
				params={{ portfolioId: portfolio.id }}
				className="flex flex-col gap-3 rounded-lg border bg-card p-4 transition-colors hover:border-border-strong sm:p-5"
			>
				<div className="flex items-start justify-between gap-3">
					<div className="flex min-w-0 flex-col gap-1">
						<span className="truncate font-medium">{portfolio.name}</span>
						<span className="text-sm text-muted-foreground">
							Виртуальный · {portfolio.positions_count}{' '}
							{plural(portfolio.positions_count, [
								'позиция',
								'позиции',
								'позиций',
							])}{' '}
							· версия {portfolio.version}
						</span>
					</div>
					{portfolio.status === 'ARCHIVED' ? (
						<Badge variant="neutral">Архив</Badge>
					) : (
						<ObservationBadge status={portfolio.observation.status} />
					)}
				</div>
				<div className="flex flex-wrap items-end justify-between gap-2">
					<Money
						value={valuation.value_kzt}
						className="text-xl font-semibold"
					/>
					<span className="flex flex-col items-end text-sm">
						<Change
							percent={valuation.pnl_pct}
							amountKzt={valuation.pnl_kzt}
						/>
						<span className="text-xs text-muted-foreground">
							с момента создания
						</span>
					</span>
				</div>
			</Link>
		</li>
	)
}
