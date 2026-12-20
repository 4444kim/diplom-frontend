import { ErrorState } from '@/shared/components/elements/ErrorState'
import { PageSkeleton } from '@/shared/components/elements/Skeletons'
import { StatGrid, StatTile } from '@/shared/components/elements/StatTile'
import { DataStamp } from '@/shared/finance/DataStamp'
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/shared/components/ui/card'
import { RunStatusBadge } from '@/modules/analysis'
import { useAdminOverview } from '../queries/queries'

export function AdminOverview() {
	const overview = useAdminOverview()

	if (overview.isPending) return <PageSkeleton />
	if (overview.isError)
		return (
			<ErrorState
				error={overview.error}
				onRetry={() => void overview.refetch()}
			/>
		)

	const data = overview.data
	const maxRuns = Math.max(...data.runs_by_status.map((item) => item.count), 1)

	return (
		<div className="flex flex-col gap-6">
			<StatGrid>
				<StatTile
					label="Пользователи"
					value={data.users_count}
					hint={`инвесторов: ${data.investors_count}`}
				/>
				<StatTile
					label="Активные портфели"
					value={data.active_portfolios_count}
				/>
				<StatTile
					label="Анализы"
					value={data.runs_count}
					hint="за всё время"
				/>
				<StatTile
					label="Версия модели"
					value={data.model_version}
				/>
			</StatGrid>
			<Card>
				<CardHeader>
					<CardTitle>Исходы анализов</CardTitle>
					<CardDescription>
						Отказы и нехватка данных — нормальная часть работы модели, а не
						сбой.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<ul className="flex flex-col gap-3">
						{data.runs_by_status
							.filter((item) => item.count > 0)
							.map((item) => (
								<li
									key={item.status}
									className="grid grid-cols-[9.5rem_1fr_2rem] items-center gap-3 text-sm"
								>
									<RunStatusBadge status={item.status} />
									<span className="h-2 overflow-hidden rounded-full bg-muted">
										<span
											className="block h-full rounded-full bg-chart-1"
											style={{ width: `${(item.count / maxRuns) * 100}%` }}
										/>
									</span>
									<span className="text-right tabular">{item.count}</span>
								</li>
							))}
					</ul>
				</CardContent>
			</Card>
			<DataStamp
				asOf={data.data.data_as_of}
				label="Рыночные данные на"
				isTest={data.data.is_test}
			/>
		</div>
	)
}
