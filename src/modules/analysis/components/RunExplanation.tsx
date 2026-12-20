import { Link } from '@tanstack/react-router'
import { DescriptionList } from '@/shared/components/elements/DescriptionList'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import { FactorList } from '@/shared/components/elements/FactorList'
import { PageHeader } from '@/shared/components/elements/PageHeader'
import { PageSkeleton } from '@/shared/components/elements/Skeletons'
import {
	formatDate,
	formatDateTime,
	formatNumber,
	formatPercent,
	formatRange,
} from '@/shared/finance/format'
import { Button } from '@/shared/components/ui/button'
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/shared/components/ui/card'
import { useRun } from '../queries/queries'
import { RunParams } from './elements/RunParams'
import { RunOutcome } from './RunOutcome'

export function RunExplanation({ runId }: { runId: string }) {
	const run = useRun(runId)

	if (run.isPending) return <PageSkeleton />
	if (run.isError)
		return (
			<ErrorState
				error={run.error}
				onRetry={() => void run.refetch()}
			/>
		)

	const { result } = run.data
	const explanation = result?.explanation
	const metrics = result?.metrics

	return (
		<div className="flex flex-col gap-6">
			<PageHeader
				backTo={{ to: '/analysis/$runId', params: { runId } }}
				title="Почему такой портфель"
				description={`Расчёт от ${formatDate(run.data.as_of)}`}
			/>
			{explanation ? (
				<>
					<Card>
						<CardHeader>
							<CardTitle>Коротко</CardTitle>
						</CardHeader>
						<CardContent>
							<p className="max-w-prose leading-relaxed">
								{explanation.summary}
							</p>
						</CardContent>
					</Card>
					<div className="grid gap-6 lg:grid-cols-2">
						<Card>
							<CardHeader>
								<CardTitle>Что повлияло на решение</CardTitle>
								<CardDescription>
									Положительные факторы повышают долю, отрицательные — снижают.
								</CardDescription>
							</CardHeader>
							<CardContent>
								<FactorList factors={explanation.factors} />
							</CardContent>
						</Card>
						{metrics && (
							<Card>
								<CardHeader>
									<CardTitle>Неопределённость</CardTitle>
									<CardDescription>
										Диапазон, в который с вероятностью около 80% попадёт
										доходность за срок, если рынок будет вести себя как в
										прошлом.
									</CardDescription>
								</CardHeader>
								<CardContent>
									<DescriptionList
										items={[
											{
												label: 'Диапазон доходности',
												value: formatRange(
													metrics.expected_return_pct.low,
													metrics.expected_return_pct.high,
												),
											},
											{
												label: 'Центральная оценка',
												value: formatPercent(metrics.expected_return_pct.mid, {
													signed: true,
												}),
											},
											{
												label: 'VaR 95%',
												value: formatPercent(-metrics.var_95_pct),
												hint: 'потеря, которую превысят в 5% случаев',
											},
											{
												label: 'CVaR 95%',
												value: formatPercent(-metrics.cvar_95_pct),
												hint: 'средняя потеря в худших 5% случаев',
											},
										]}
									/>
								</CardContent>
							</Card>
						)}
					</div>
					<Card>
						<CardHeader>
							<CardTitle>Допущения расчёта</CardTitle>
						</CardHeader>
						<CardContent>
							<ul className="flex list-disc flex-col gap-2 pl-5 text-sm">
								{explanation.assumptions.map((item) => (
									<li key={item}>{item}</li>
								))}
							</ul>
						</CardContent>
					</Card>
				</>
			) : (
				<Card>
					<CardContent>
						<p className="text-sm text-muted-foreground">
							Для этого расчёта нет объяснения: модель не сформировала портфель.
						</p>
					</CardContent>
				</Card>
			)}
			{run.data.status === 'READY' && <RunOutcome runId={runId} />}
			<div className="grid gap-6 lg:grid-cols-2">
				<Card>
					<CardHeader>
						<CardTitle>Параметры</CardTitle>
					</CardHeader>
					<CardContent>
						<RunParams params={run.data.params} />
					</CardContent>
				</Card>
				<Card>
					<CardHeader>
						<CardTitle>Данные и доказательства</CardTitle>
					</CardHeader>
					<CardContent className="flex flex-col gap-4">
						<DescriptionList
							items={[
								{
									label: 'Номер расчёта',
									value: run.data.id.slice(0, 8).toUpperCase(),
								},
								{ label: 'Котировки на', value: formatDate(run.data.as_of) },
								{
									label: 'Курс USD/KZT',
									value: formatNumber(result?.usd_kzt ?? null),
								},
								{
									label: 'Версия модели',
									value: run.data.model_version ?? '—',
								},
								{ label: 'Версия данных', value: run.data.data_version ?? '—' },
								{
									label: 'Завершён',
									value: formatDateTime(run.data.finished_at),
								},
								{
									label: 'Источник котировок',
									value: run.data.is_test
										? 'Тестовые данные'
										: 'Рыночные данные',
								},
							]}
						/>
						<Button
							asChild
							variant="outline"
						>
							<Link to="/profile/methodology">Как работает модель</Link>
						</Button>
					</CardContent>
				</Card>
			</div>
		</div>
	)
}
