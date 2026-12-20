import { Link, linkOptions } from '@tanstack/react-router'
import { CalendarDays, ChartPie, Sparkles } from 'lucide-react'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import { LinkList } from '@/shared/components/elements/LinkList'
import { PageSkeleton } from '@/shared/components/elements/Skeletons'
import { DataStamp } from '@/shared/finance/DataStamp'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { limitStatusMeta } from '@/modules/portfolio'
import { isBriefSeen } from '../lib/briefSeen'
import { useDailyBrief, useHome } from '../queries/queries'
import { DecisionCard } from './DecisionCard'
import { PortfolioHero } from './PortfolioHero'

export function HomeDashboard() {
	const home = useHome()
	const brief = useDailyBrief()

	if (home.isPending) return <PageSkeleton />
	if (home.isError)
		return (
			<ErrorState
				error={home.error}
				onRetry={() => void home.refetch()}
			/>
		)

	const { portfolio, latest_run: latestRun, data } = home.data
	const risk = brief.data?.risk
	const briefFresh = brief.data?.available && !isBriefSeen(brief.data.brief_key)

	return (
		<div className="flex flex-col gap-6">
			{portfolio ? (
				<PortfolioHero portfolio={portfolio} />
			) : (
				<section className="flex flex-col items-start gap-4 rounded-xl bg-primary p-5 text-primary-foreground sm:p-6">
					<Sparkles className="size-6" />
					<div className="flex flex-col gap-1">
						<h2 className="text-title">Соберите первый виртуальный портфель</h2>
						<p className="max-w-prose text-primary-foreground/80">
							Модель подберёт акции и ETF США под вашу сумму, срок и допустимую
							потерю — или честно скажет, что это невозможно.
						</p>
					</div>
					<Button
						asChild
						variant="secondary"
						size="lg"
					>
						<Link to="/analysis">Провести анализ</Link>
					</Button>
				</section>
			)}

			<div className="grid gap-6 lg:grid-cols-2">
				{latestRun && <DecisionCard run={latestRun} />}
				<LinkList
					items={[
						{
							id: 'brief',
							link: { to: '/brief' },
							icon: CalendarDays,
							label: 'Сводка за сегодня',
							description: brief.data?.available
								? 'Что изменилось с прошлого торгового дня'
								: 'Появится, когда будет портфель',
							trailing: briefFresh && <Badge variant="info">Новая</Badge>,
						},
						...(portfolio && risk
							? [
									{
										id: 'risk',
										link: linkOptions({
											to: '/portfolios/$portfolioId',
											params: { portfolioId: portfolio.id },
											search: { tab: 'risk' },
										}),
										icon: ChartPie,
										label: 'Риск портфеля',
										description: limitStatusMeta[risk.limit_status].description,
										trailing: (
											<Badge
												variant={limitStatusMeta[risk.limit_status].variant}
											>
												{limitStatusMeta[risk.limit_status].label}
											</Badge>
										),
									},
								]
							: []),
					]}
				/>
			</div>

			<DataStamp
				asOf={data.data_as_of}
				label="Рыночные данные на"
				isTest={data.is_test}
			/>
		</div>
	)
}
