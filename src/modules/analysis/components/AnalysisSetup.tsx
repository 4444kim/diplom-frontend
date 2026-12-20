import { UserRoundPen } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { errorMessage } from '@/shared/api/errors'
import { EmptyState } from '@/shared/components/elements/EmptyState'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import { Segmented } from '@/shared/components/elements/Segmented'
import { CardSkeleton } from '@/shared/components/elements/Skeletons'
import { SubmitButton } from '@/shared/components/elements/SubmitButton'
import { useIdempotencyKey } from '@/shared/hooks/useIdempotencyKey'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from '@/shared/components/ui/card'
import {
	Field,
	FieldDescription,
	FieldLabel,
} from '@/shared/components/ui/field'
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/shared/components/ui/select'
import { usePortfolios } from '@/modules/portfolio'
import { ProfileSummary, useCurrentProfile } from '@/modules/risk-profile'
import { useStartAnalysis } from '../queries/mutations'
import { TickerPicker } from './elements/TickerPicker'

type Source = 'new' | 'portfolio'

const sources = [
	{ value: 'new', label: 'Новый портфель' },
	{ value: 'portfolio', label: 'Пересмотреть мой' },
] as const

export function AnalysisSetup() {
	const search = useSearch({ from: '/_app/analysis/' })
	const navigate = useNavigate()
	const profile = useCurrentProfile()
	const portfolios = usePortfolios()
	const start = useStartAnalysis()
	const idempotency = useIdempotencyKey()
	const initialPortfolio = search.portfolio ?? null
	const [source, setSource] = useState<Source>(
		initialPortfolio ? 'portfolio' : 'new',
	)
	const [portfolioId, setPortfolioId] = useState(initialPortfolio)
	const [tickers, setTickers] = useState(() =>
		(search.include ?? '')
			.split(',')
			.map((item) => item.trim().toUpperCase())
			.filter(Boolean),
	)

	if (profile.isPending) return <CardSkeleton lines={6} />
	if (profile.isError)
		return (
			<ErrorState
				error={profile.error}
				onRetry={() => void profile.refetch()}
			/>
		)
	if (!profile.data)
		return (
			<EmptyState
				icon={UserRoundPen}
				title="Сначала заполните параметры"
				description="Сумма, срок и допустимая потеря нужны, чтобы подобрать портфель."
				action={
					<Button asChild>
						<Link to="/setup">Заполнить параметры</Link>
					</Button>
				}
			/>
		)

	const activePortfolios = portfolios.data ?? []
	const selectedPortfolio =
		source === 'portfolio'
			? (portfolioId ?? activePortfolios[0]?.id)
			: undefined

	const submit = () =>
		start.mutate(
			{
				idempotencyKey: idempotency.key,
				body: {
					include_tickers: tickers.length ? tickers : undefined,
					source_portfolio_id: selectedPortfolio,
				},
			},
			{
				onSuccess: (run) => {
					idempotency.renew()
					void navigate({ to: '/analysis/$runId', params: { runId: run.id } })
				},
			},
		)

	return (
		<div className="grid gap-6 lg:grid-cols-[1fr_20rem] lg:items-start">
			<Card>
				<CardHeader>
					<CardTitle>Что анализируем</CardTitle>
					<CardDescription>
						Модель подберёт распределение акций и ETF США в рамках вашего лимита
						потерь или объяснит, почему это невозможно.
					</CardDescription>
				</CardHeader>
				<CardContent className="flex flex-col gap-6">
					{activePortfolios.length > 0 && (
						<Field>
							<FieldLabel>Основа анализа</FieldLabel>
							<Segmented
								label="Основа анализа"
								value={source}
								options={sources}
								onChange={setSource}
							/>
							{source === 'portfolio' && (
								<Select
									value={selectedPortfolio}
									onValueChange={setPortfolioId}
								>
									<SelectTrigger
										aria-label="Портфель"
										className="w-full sm:w-80"
									>
										<SelectValue placeholder="Выберите портфель" />
									</SelectTrigger>
									<SelectContent>
										<SelectGroup>
											{activePortfolios.map((item) => (
												<SelectItem
													key={item.id}
													value={item.id}
												>
													{item.name}
												</SelectItem>
											))}
										</SelectGroup>
									</SelectContent>
								</Select>
							)}
							<FieldDescription>
								{source === 'portfolio'
									? 'Текущие позиции портфеля войдут в расчёт. Сам портфель не изменится.'
									: 'Модель выберет инструменты с нуля.'}
							</FieldDescription>
						</Field>
					)}
					<Field>
						<FieldLabel>Обязательно учесть тикеры</FieldLabel>
						<TickerPicker
							value={tickers}
							onChange={setTickers}
						/>
						<FieldDescription>
							Необязательно. До 10 инструментов, каждый не больше 8%.
						</FieldDescription>
					</Field>
					{start.isError && (
						<Alert variant="negative">
							<AlertDescription>{errorMessage(start.error)}</AlertDescription>
						</Alert>
					)}
				</CardContent>
				<CardFooter>
					<SubmitButton
						type="button"
						size="lg"
						className="w-full sm:w-auto"
						pending={start.isPending}
						onClick={submit}
					>
						Провести анализ
					</SubmitButton>
				</CardFooter>
			</Card>
			<Card>
				<CardHeader>
					<CardTitle>Ваши параметры</CardTitle>
					<CardDescription>
						Версия {profile.data.version}. Расчёт сохранит их снимок.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<ProfileSummary profile={profile.data} />
				</CardContent>
				<CardFooter>
					<Button
						asChild
						variant="outline"
						className="w-full"
					>
						<Link to="/profile/parameters/edit">Изменить параметры</Link>
					</Button>
				</CardFooter>
			</Card>
		</div>
	)
}
