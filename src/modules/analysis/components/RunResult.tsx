import { BookOpenText, FileText, FolderOpen, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import type { AllocationItemResponse, RunResponse } from '@/shared/api/contract'
import { errorMessage } from '@/shared/api/errors'
import { AllocationBar } from '@/shared/components/elements/AllocationBar'
import { Disclosure } from '@/shared/components/elements/Disclosure'
import { MetricsGrid } from '@/shared/components/elements/MetricsGrid'
import { Section } from '@/shared/components/elements/Section'
import { SubmitButton } from '@/shared/components/elements/SubmitButton'
import { DataStamp } from '@/shared/finance/DataStamp'
import { formatKzt, formatMonths, formatPercent } from '@/shared/finance/format'
import { useIdempotencyKey } from '@/shared/hooks/useIdempotencyKey'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { useSavePortfolio } from '@/modules/portfolio'
import { AllocationList } from './AllocationList'
import { AlternativesList } from './AlternativesList'
import { AssetQuickView } from './AssetQuickView'
import { StressList } from './StressList'

const TOP_LABELS = 5

export function RunResult({ run }: { run: RunResponse }) {
	const navigate = useNavigate()
	const save = useSavePortfolio()
	const idempotency = useIdempotencyKey()
	const [selected, setSelected] = useState<AllocationItemResponse | null>(null)
	const result = run.result
	if (!result?.metrics) return null

	const capital = Number(run.params.capital_kzt)
	const lossKzt = (capital * run.params.max_loss_pct) / 100
	const allocation = result.allocation
	const barItems = [
		...allocation
			.slice(0, TOP_LABELS)
			.map((item) => ({ label: item.ticker, weight: item.weight })),
		...(allocation.length > TOP_LABELS
			? [
					{
						label: 'Остальные',
						weight: allocation
							.slice(TOP_LABELS)
							.reduce((sum, item) => sum + item.weight, 0),
					},
				]
			: []),
	]

	const saveCta = run.portfolio_id ? (
		<Button
			asChild
			size="lg"
			className="flex-1 sm:flex-none"
		>
			<Link
				to="/portfolios/$portfolioId"
				params={{ portfolioId: run.portfolio_id }}
			>
				<FolderOpen data-icon="inline-start" />
				Открыть портфель
			</Link>
		</Button>
	) : (
		<SubmitButton
			type="button"
			size="lg"
			className="flex-1 sm:flex-none"
			pending={save.isPending}
			onClick={() =>
				save.mutate(
					{ runId: run.id, idempotencyKey: idempotency.key },
					{
						onSuccess: (portfolio) =>
							void navigate({
								to: '/portfolios/$portfolioId',
								params: { portfolioId: portfolio.id },
							}),
					},
				)
			}
		>
			Сохранить виртуальный портфель
		</SubmitButton>
	)

	return (
		<div className="flex flex-col gap-8 pb-4">
			<section className="flex flex-col gap-4 rounded-xl bg-primary p-5 text-primary-foreground sm:p-6">
				<div className="flex items-center gap-2 text-sm text-primary-foreground/80">
					<ShieldCheck className="size-4" />
					Найден портфель в рамках вашего лимита
				</div>
				<p className="tabular text-display font-semibold">
					{formatKzt(capital)}
				</p>
				<dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
					<div>
						<dt className="text-primary-foreground/70">Срок</dt>
						<dd className="font-medium">
							{formatMonths(run.params.horizon_months)}
						</dd>
					</div>
					<div>
						<dt className="text-primary-foreground/70">Лимит потерь</dt>
						<dd className="tabular font-medium">
							{formatPercent(run.params.max_loss_pct, { fractionDigits: 0 })} ·{' '}
							{formatKzt(lossKzt)}
						</dd>
					</div>
					<div>
						<dt className="text-primary-foreground/70">Инструментов</dt>
						<dd className="font-medium">{allocation.length}</dd>
					</div>
				</dl>
			</section>

			{save.isError && (
				<Alert variant="negative">
					<AlertDescription>{errorMessage(save.error)}</AlertDescription>
				</Alert>
			)}

			<Section
				title="Оценка риска и доходности"
				description="Модельная оценка за весь срок. Это не гарантия результата."
			>
				<MetricsGrid
					metrics={result.metrics}
					capitalKzt={capital}
				/>
			</Section>

			<Section
				title="Состав портфеля"
				description="Нажмите на позицию, чтобы узнать, почему она включена."
			>
				<AllocationBar
					items={barItems}
					showLegend
				/>
				<AllocationList
					items={allocation}
					onSelect={setSelected}
				/>
			</Section>

			<div className="flex flex-col gap-3">
				<Disclosure summary="Стресс-сценарии">
					<StressList
						items={result.stress}
						capitalKzt={capital}
					/>
				</Disclosure>
				{result.alternatives.length > 0 && (
					<Disclosure summary="Другие допустимые варианты">
						<AlternativesList
							current={result.metrics}
							alternatives={result.alternatives}
						/>
					</Disclosure>
				)}
			</div>

			<div className="grid gap-3 sm:grid-cols-2">
				<Button
					asChild
					variant="outline"
					size="lg"
				>
					<Link
						to="/analysis/$runId/explanation"
						params={{ runId: run.id }}
					>
						<BookOpenText data-icon="inline-start" />
						Почему такой портфель
					</Link>
				</Button>
				<Button
					asChild
					variant="outline"
					size="lg"
				>
					<Link
						to="/analysis/$runId/report"
						params={{ runId: run.id }}
					>
						<FileText data-icon="inline-start" />
						Создать отчёт
					</Link>
				</Button>
			</div>

			<DataStamp
				asOf={run.as_of}
				label={`Модель ${run.model_version ?? '—'}, котировки на`}
				isTest={run.is_test}
			/>

			<div className="sticky bottom-[calc(var(--nav-bottom-height)+var(--safe-bottom))] -mx-4 flex border-t bg-background/95 px-4 py-3 backdrop-blur md:bottom-0 md:mx-0 md:rounded-lg md:border md:px-4">
				{saveCta}
			</div>

			<AssetQuickView
				item={selected}
				runId={run.id}
				onClose={() => setSelected(null)}
			/>
		</div>
	)
}
