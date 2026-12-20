import { Link } from '@tanstack/react-router'
import type { PortfolioSummaryResponse } from '@/shared/api/contract'
import { Change } from '@/shared/finance/Change'
import { DataStamp } from '@/shared/finance/DataStamp'
import { Money } from '@/shared/finance/Money'
import { Button } from '@/shared/components/ui/button'

export function PortfolioHero({
	portfolio,
}: {
	portfolio: PortfolioSummaryResponse
}) {
	const { valuation } = portfolio
	return (
		<section className="flex flex-col gap-5 rounded-xl bg-primary p-5 text-primary-foreground sm:p-6">
			<div className="flex flex-col gap-1">
				<Link
					to="/portfolios/$portfolioId"
					params={{ portfolioId: portfolio.id }}
					className="w-fit text-sm text-primary-foreground/80 hover:underline"
				>
					{portfolio.name} · виртуальный
				</Link>
				<Money
					value={valuation.value_kzt}
					className="text-display font-semibold"
				/>
				<div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-primary-foreground/80">
					<span>
						<Change
							percent={valuation.day_change_pct}
							amountKzt={valuation.day_change_kzt}
							className="text-primary-foreground"
						/>{' '}
						за день
					</span>
					<span>
						<Change
							percent={valuation.pnl_pct}
							className="text-primary-foreground"
						/>{' '}
						с момента создания
					</span>
				</div>
			</div>
			<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
				<Button
					asChild
					variant="secondary"
					size="lg"
				>
					<Link
						to="/analysis"
						search={{ portfolio: portfolio.id }}
					>
						Пересмотреть портфель
					</Link>
				</Button>
				<DataStamp
					asOf={valuation.as_of}
					label="Цены на"
					isTest={valuation.is_test}
					className="text-primary-foreground/70 [&_span]:text-primary-foreground/80"
				/>
			</div>
		</section>
	)
}
