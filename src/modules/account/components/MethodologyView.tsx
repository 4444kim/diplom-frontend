import type { DataSourceResponse } from '@/shared/api/contract'
import { DescriptionList } from '@/shared/components/elements/DescriptionList'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import { CardSkeleton } from '@/shared/components/elements/Skeletons'
import { formatDate, formatDateTime } from '@/shared/finance/format'
import { Badge, type BadgeVariant } from '@/shared/components/ui/badge'
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/shared/components/ui/card'
import { useDataSources, useModelInfo } from '../queries/queries'

const sourceLabels: Record<DataSourceResponse['key'], string> = {
	MARKET_BARS: 'Котировки акций и ETF',
	FX_RATES: 'Курс USD/KZT',
}

const providerLabels: Record<
	NonNullable<DataSourceResponse['provider']>,
	string
> = {
	ALPACA: 'Alpaca Market Data',
	NBRK: 'Национальный банк РК',
	TEST: 'Тестовый генератор',
}

const statusMeta: Record<
	DataSourceResponse['status'],
	{ label: string; variant: BadgeVariant }
> = {
	OK: { label: 'Актуально', variant: 'positive' },
	STALE: { label: 'Устарело', variant: 'warning' },
	FAILED: { label: 'Сбой', variant: 'negative' },
	NEVER_SYNCED: { label: 'Не загружалось', variant: 'neutral' },
	NOT_CONFIGURED: { label: 'Не настроено', variant: 'neutral' },
}

const riskMethods = [
	{
		label: 'Волатильность',
		value: 'Стандартное отклонение дневной доходности, в годовом выражении',
	},
	{
		label: 'VaR и CVaR 95%',
		value: 'Параметрическая оценка потерь за срок по ковариациям активов',
	},
	{ label: 'Просадка', value: 'Падение от исторического пика до минимума' },
	{ label: 'Диапазон доходности', value: '80% интервал модельной оценки' },
]

export function MethodologyView() {
	const sources = useDataSources()
	const model = useModelInfo()

	return (
		<div className="flex flex-col gap-6">
			<Card>
				<CardHeader>
					<CardTitle>Источники данных</CardTitle>
				</CardHeader>
				<CardContent>
					{sources.isPending ? (
						<CardSkeleton className="border-0 p-0" />
					) : sources.isError ? (
						<ErrorState
							error={sources.error}
							onRetry={() => void sources.refetch()}
						/>
					) : (
						<ul className="flex flex-col divide-y">
							{sources.data.map((source) => (
								<li
									key={source.key}
									className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0"
								>
									<span className="flex flex-wrap items-center justify-between gap-2">
										<span className="font-medium">
											{sourceLabels[source.key]}
										</span>
										<Badge variant={statusMeta[source.status].variant}>
											{statusMeta[source.status].label}
										</Badge>
									</span>
									<span className="text-sm text-muted-foreground">
										{source.provider
											? providerLabels[source.provider]
											: 'Источник не задан'}{' '}
										· данные на {formatDate(source.data_as_of)} · обновлено{' '}
										{formatDateTime(source.last_success_at)}
									</span>
								</li>
							))}
						</ul>
					)}
				</CardContent>
			</Card>
			<Card>
				<CardHeader>
					<CardTitle>Как работает модель</CardTitle>
					{model.data && (
						<CardDescription>{model.data.model_type}</CardDescription>
					)}
				</CardHeader>
				<CardContent className="flex flex-col gap-5">
					{model.isPending ? (
						<CardSkeleton className="border-0 p-0" />
					) : model.isError ? (
						<ErrorState
							error={model.error}
							onRetry={() => void model.refetch()}
						/>
					) : (
						<>
							<p className="max-w-prose leading-relaxed">
								{model.data.description}
							</p>
							<DescriptionList
								items={[
									{ label: 'Версия', value: model.data.model_version },
									{
										label: 'Период обучения',
										value: model.data.trained_period
											? `${formatDate(model.data.trained_period.from)} — ${formatDate(model.data.trained_period.to)}`
											: '—',
									},
								]}
							/>
							<div className="flex flex-col gap-2">
								<h3 className="text-sm font-medium">Ограничения</h3>
								<ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm">
									{model.data.limitations.map((item) => (
										<li key={item}>{item}</li>
									))}
								</ul>
							</div>
						</>
					)}
				</CardContent>
			</Card>
			<Card>
				<CardHeader>
					<CardTitle>Как считаем риск</CardTitle>
				</CardHeader>
				<CardContent>
					<DescriptionList items={riskMethods} />
				</CardContent>
			</Card>
		</div>
	)
}
