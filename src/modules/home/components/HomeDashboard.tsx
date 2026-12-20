import { Link } from '@tanstack/react-router'
import { CalendarDays, ChevronRight } from 'lucide-react'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import { PageSkeleton } from '@/shared/components/elements/Skeletons'
import { DataStamp } from '@/shared/finance/DataStamp'
import { Badge } from '@/shared/components/ui/badge'
import { isBriefSeen } from '../lib/briefSeen'
import { useDailyBrief, useHome } from '../queries/queries'
import { HomeSummary } from './HomeSummary'
import { HomeWarnings } from './HomeWarnings'
import { QuickActions } from './QuickActions'
import { StartChoice } from './StartChoice'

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

	const data = home.data
	const briefAvailable = Boolean(brief.data?.available)
	const briefFresh = brief.data?.available && !isBriefSeen(brief.data.brief_key)

	if (!data.portfolio)
		return (
			<div className="flex flex-col gap-6">
				<StartChoice />
				<DataStamp
					asOf={data.data.data_as_of}
					label="Рыночные данные на"
					isTest={data.data.is_test}
				/>
			</div>
		)

	return (
		<div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_16rem]">
			<div className="flex min-w-0 flex-col gap-6">
				<HomeSummary home={data} />
				<HomeWarnings warnings={data.warnings} />
			</div>
			<aside className="flex flex-col gap-6">
				<section
					aria-labelledby="quick-actions-title"
					className="flex flex-col gap-3"
				>
					<h2
						id="quick-actions-title"
						className="text-base font-semibold"
					>
						Действия
					</h2>
					<QuickActions home={data} />
				</section>
				{briefAvailable && (
					<Link
						to="/brief"
						className="group flex items-center gap-3 rounded-lg border bg-card p-4 transition-colors hover:bg-muted/50"
					>
						<CalendarDays
							aria-hidden
							className="size-5 shrink-0 text-primary"
						/>
						<span className="flex min-w-0 flex-1 flex-col">
							<span className="flex items-center gap-2 font-medium">
								Сводка дня
								{briefFresh && <Badge variant="info">Новая</Badge>}
							</span>
							<span className="text-sm text-muted-foreground">
								Что изменилось с прошлого торгового дня
							</span>
						</span>
						<ChevronRight
							aria-hidden
							className="size-4 text-subtle-foreground"
						/>
					</Link>
				)}
				<DataStamp
					asOf={data.data.data_as_of}
					label="Рыночные данные на"
					isTest={data.data.is_test}
				/>
			</aside>
		</div>
	)
}
