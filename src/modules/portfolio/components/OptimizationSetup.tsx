import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { errorMessage } from '@/shared/api/errors'
import { ChipGroup } from '@/shared/components/elements/ChipGroup'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import { PageHeader } from '@/shared/components/elements/PageHeader'
import { PageSkeleton } from '@/shared/components/elements/Skeletons'
import { SubmitButton } from '@/shared/components/elements/SubmitButton'
import { formatDate } from '@/shared/finance/format'
import { useIdempotencyKey } from '@/shared/hooks/useIdempotencyKey'
import { cn } from '@/shared/lib/cn'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import {
	Card,
	CardContent,
	CardFooter,
	CardHeader,
	CardTitle,
} from '@/shared/components/ui/card'
import {
	Field,
	FieldDescription,
	FieldLabel,
	FieldLegend,
	FieldSet,
} from '@/shared/components/ui/field'
import { RadioGroup, RadioGroupItem } from '@/shared/components/ui/radio-group'
import { objectiveMeta, type Objective } from '../lib/labels'
import { useOptimize } from '../queries/mutations'
import { usePortfolio } from '../queries/queries'

const objectives = Object.keys(objectiveMeta) as Objective[]
const weightOptions = ['20', '30', '40', '50', '100'].map((value) => ({
	value,
	label: `${value}%`,
}))

export function OptimizationSetup({ portfolioId }: { portfolioId: string }) {
	const navigate = useNavigate()
	const portfolio = usePortfolio(portfolioId)
	const optimize = useOptimize(portfolioId)
	const idempotency = useIdempotencyKey()
	const [objective, setObjective] = useState<Objective>('MIN_RISK')
	const [maxWeight, setMaxWeight] = useState('30')

	if (portfolio.isPending) return <PageSkeleton />
	if (portfolio.isError)
		return (
			<ErrorState
				error={portfolio.error}
				onRetry={() => void portfolio.refetch()}
			/>
		)

	const submit = () =>
		optimize.mutate(
			{
				idempotencyKey: idempotency.key,
				body: { objective, max_weight_pct: Number(maxWeight) },
			},
			{
				onSuccess: (run) => {
					idempotency.renew()
					void navigate({
						to: '/portfolios/$portfolioId/optimize/$runId',
						params: { portfolioId, runId: run.id },
					})
				},
			},
		)

	return (
		<div className="flex flex-col gap-6">
			<PageHeader
				backTo={{
					to: '/portfolios/$portfolioId',
					params: { portfolioId },
					search: { tab: 'risk' },
				}}
				title="Оптимизация"
				description={`${portfolio.data.name} · версия ${portfolio.data.version} от ${formatDate(portfolio.data.priced_on)}`}
			/>
			<Card className="max-w-2xl">
				<CardHeader>
					<CardTitle>Что улучшить</CardTitle>
				</CardHeader>
				<CardContent className="flex flex-col gap-6">
					<FieldSet>
						<FieldLegend className="sr-only">Цель оптимизации</FieldLegend>
						<RadioGroup
							value={objective}
							onValueChange={(value) => setObjective(value as Objective)}
							className="gap-3"
						>
							{objectives.map((item) => (
								<FieldLabel
									key={item}
									htmlFor={`objective-${item}`}
									className={cn(
										'flex cursor-pointer items-start gap-3 rounded-lg border p-4 font-normal transition-colors',
										objective === item && 'border-primary bg-secondary',
									)}
								>
									<RadioGroupItem
										id={`objective-${item}`}
										value={item}
										className="mt-0.5"
									/>
									<span className="flex flex-col gap-1">
										<span className="font-medium">
											{objectiveMeta[item].label}
										</span>
										<span className="text-sm text-muted-foreground">
											{objectiveMeta[item].description}
										</span>
									</span>
								</FieldLabel>
							))}
						</RadioGroup>
					</FieldSet>
					<Field>
						<FieldLabel>Максимальная доля одной позиции</FieldLabel>
						<ChipGroup
							label="Максимальная доля одной позиции"
							value={maxWeight}
							options={weightOptions}
							onChange={setMaxWeight}
						/>
						<FieldDescription>
							Ваш лимит потерь сохраняется — оптимизация не повысит риск выше
							него.
						</FieldDescription>
					</Field>
					{optimize.isError && (
						<Alert variant="negative">
							<AlertDescription>
								{errorMessage(optimize.error)}
							</AlertDescription>
						</Alert>
					)}
				</CardContent>
				<CardFooter>
					<SubmitButton
						type="button"
						size="lg"
						className="w-full sm:w-auto"
						pending={optimize.isPending}
						onClick={submit}
					>
						Рассчитать вариант
					</SubmitButton>
				</CardFooter>
			</Card>
		</div>
	)
}
