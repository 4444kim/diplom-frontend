import { Sparkles } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { FactorList } from '@/shared/components/elements/FactorList'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import { StatGrid, StatTile } from '@/shared/components/elements/StatTile'
import { DataStamp } from '@/shared/finance/DataStamp'
import { formatMonths, formatPercent } from '@/shared/finance/format'
import { Badge, type BadgeVariant } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from '@/shared/components/ui/card'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { useAssessment } from '../queries/queries'

const signals: Record<string, { label: string; variant: BadgeVariant }> = {
	POSITIVE: { label: 'Позитивная оценка', variant: 'positive' },
	NEUTRAL: { label: 'Нейтральная оценка', variant: 'neutral' },
	NEGATIVE: { label: 'Сдержанная оценка', variant: 'warning' },
}

export function AssessmentCard({
	ticker,
	available,
}: {
	ticker: string
	available: boolean
}) {
	const assessment = useAssessment(ticker, available)
	const signal = assessment.data ? signals[assessment.data.signal] : undefined

	return (
		<Card>
			<CardHeader>
				<CardTitle className="flex items-center gap-2">
					<Sparkles
						aria-hidden
						className="size-4 text-primary"
					/>
					Оценка модели
				</CardTitle>
				<CardDescription>
					Модельная оценка, а не совет купить. Подходит ли инструмент именно
					вам, покажет анализ с вашими параметрами.
				</CardDescription>
			</CardHeader>
			<CardContent className="flex flex-col gap-5">
				{!available ? (
					<p className="text-sm text-muted-foreground">
						Для этого инструмента недостаточно истории, поэтому модель его не
						оценивает.
					</p>
				) : assessment.isPending ? (
					<Skeleton className="h-40 w-full" />
				) : assessment.isError ? (
					<ErrorState
						error={assessment.error}
						onRetry={() => void assessment.refetch()}
					/>
				) : (
					<>
						{signal && <Badge variant={signal.variant}>{signal.label}</Badge>}
						<StatGrid className="lg:grid-cols-3">
							<StatTile
								label="Ожидаемая доходность"
								value={formatPercent(assessment.data.expected_return_pct, {
									signed: true,
								})}
								hint="годовых, оценка"
							/>
							<StatTile
								label="Ожидаемая волатильность"
								value={formatPercent(assessment.data.volatility_pct)}
							/>
							<StatTile
								label="Горизонт оценки"
								value={formatMonths(assessment.data.horizon_months)}
							/>
						</StatGrid>
						<div className="flex flex-col gap-3">
							<h3 className="text-sm font-medium">Что повлияло на оценку</h3>
							<FactorList factors={assessment.data.factors} />
						</div>
						<DataStamp
							asOf={assessment.data.as_of}
							label={`Модель ${assessment.data.model_version}, данные на`}
							isTest={assessment.data.is_test}
						/>
					</>
				)}
			</CardContent>
			<CardFooter>
				<Button
					asChild
					variant="outline"
				>
					<Link
						to="/analysis"
						search={{ include: ticker }}
					>
						Проверить в моём сценарии
					</Link>
				</Button>
			</CardFooter>
		</Card>
	)
}
