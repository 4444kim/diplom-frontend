import { CircleOff, DatabaseZap, OctagonX, TriangleAlert } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import type { RunResponse } from '@/shared/api/contract'
import { DataStamp } from '@/shared/finance/DataStamp'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from '@/shared/components/ui/card'
import { reasonOf } from '../lib/reasons'
import { RunParams } from './elements/RunParams'

const icons = {
	INFEASIBLE: CircleOff,
	INSUFFICIENT_DATA: DatabaseZap,
	FAILED: OctagonX,
	CANCELLED: TriangleAlert,
} as const

const titles = {
	INFEASIBLE: 'Подходящий портфель не найден',
	INSUFFICIENT_DATA: 'Недостаточно данных',
	FAILED: 'Расчёт не завершён',
	CANCELLED: 'Расчёт отменён',
} as const

type RejectedStatus = keyof typeof icons

export const isRejected = (
	status: RunResponse['status'],
): status is RejectedStatus => status in icons

export function RunRejected({
	run,
	status,
}: {
	run: RunResponse
	status: RejectedStatus
}) {
	const Icon = icons[status]
	const reason = status === 'CANCELLED' ? null : reasonOf(run.reason_code)
	const remaining = run.params.include_tickers.filter(
		(ticker) => !run.missing_tickers.includes(ticker),
	)
	const retryHref = remaining.length
		? `/analysis?include=${remaining.join(',')}`
		: '/analysis'
	const editable = status === 'INFEASIBLE'

	return (
		<div className="grid gap-6 lg:grid-cols-[1fr_20rem] lg:items-start">
			<div className="flex flex-col gap-6">
				<div className="flex flex-col items-start gap-4">
					<span className="flex size-12 items-center justify-center rounded-full bg-warning-soft text-warning">
						<Icon className="size-6" />
					</span>
					<div className="flex flex-col gap-2">
						<h2 className="text-title">{titles[status]}</h2>
						<p className="max-w-prose text-muted-foreground">
							{status === 'INFEASIBLE'
								? 'Это полноценный результат анализа: при ваших ограничениях модель не может предложить портфель, не нарушив их.'
								: status === 'CANCELLED'
									? 'Вы остановили расчёт. Параметры сохранены — его можно запустить снова.'
									: 'Без надёжных данных модель не будет давать оценку.'}
						</p>
					</div>
				</div>

				{reason && (
					<Card>
						<CardHeader>
							<CardTitle>{reason.title}</CardTitle>
						</CardHeader>
						<CardContent className="flex flex-col gap-3 text-sm">
							<p>{reason.description}</p>
							{run.missing_tickers.length > 0 && (
								<div className="flex flex-wrap items-center gap-2">
									<span className="text-muted-foreground">
										Не хватает истории:
									</span>
									{run.missing_tickers.map((ticker) => (
										<Badge
											key={ticker}
											variant="warning"
										>
											{ticker}
										</Badge>
									))}
								</div>
							)}
							<p className="font-medium">{reason.fix}</p>
						</CardContent>
					</Card>
				)}

				<div className="flex flex-col gap-3 sm:flex-row">
					{editable ? (
						<Button
							asChild
							size="lg"
						>
							<Link to="/profile/parameters/edit">Изменить параметры</Link>
						</Button>
					) : (
						<Button
							asChild
							size="lg"
						>
							<Link to={retryHref}>
								{run.missing_tickers.length
									? 'Повторить без этих тикеров'
									: 'Повторить анализ'}
							</Link>
						</Button>
					)}
					<Button
						asChild
						variant="outline"
						size="lg"
					>
						<Link to="/analysis/history">История анализов</Link>
					</Button>
				</div>
				<DataStamp
					asOf={run.as_of}
					label="Дата расчёта"
					isTest={run.is_test}
				/>
			</div>
			<Card>
				<CardHeader>
					<CardTitle>Параметры расчёта</CardTitle>
				</CardHeader>
				<CardContent>
					<RunParams params={run.params} />
				</CardContent>
			</Card>
		</div>
	)
}
