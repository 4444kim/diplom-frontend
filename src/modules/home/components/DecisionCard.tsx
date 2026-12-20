import { Link } from '@tanstack/react-router'
import type { RunSummaryResponse } from '@/shared/api/contract'
import { formatDate, formatRange } from '@/shared/finance/format'
import { Button } from '@/shared/components/ui/button'
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from '@/shared/components/ui/card'
import { reasonOf, RunStatusBadge } from '@/modules/analysis'

export function DecisionCard({ run }: { run: RunSummaryResponse }) {
	const ready = run.status === 'READY'
	return (
		<Card>
			<CardHeader>
				<CardTitle className="flex flex-wrap items-center gap-2">
					Последнее решение
					<RunStatusBadge status={run.status} />
				</CardTitle>
				<CardDescription>Расчёт от {formatDate(run.as_of)}</CardDescription>
			</CardHeader>
			<CardContent className="text-sm">
				{ready && run.expected_return_pct ? (
					<p>
						Ожидаемая доходность за срок{' '}
						<span className="tabular font-medium">
							{formatRange(
								run.expected_return_pct.low,
								run.expected_return_pct.high,
							)}
						</span>
						. Это оценка, а не гарантия.
					</p>
				) : (
					<p>{reasonOf(run.reason_code).title}.</p>
				)}
			</CardContent>
			<CardFooter className="flex-wrap gap-2">
				<Button
					asChild
					variant="outline"
					size="sm"
				>
					<Link
						to="/analysis/$runId"
						params={{ runId: run.id }}
					>
						Подробнее
					</Link>
				</Button>
				{ready && (
					<Button
						asChild
						variant="ghost"
						size="sm"
					>
						<Link
							to="/analysis/$runId/explanation"
							params={{ runId: run.id }}
						>
							Почему
						</Link>
					</Button>
				)}
				<Button
					asChild
					variant="ghost"
					size="sm"
				>
					<Link to="/analysis">Пересчитать</Link>
				</Button>
			</CardFooter>
		</Card>
	)
}
