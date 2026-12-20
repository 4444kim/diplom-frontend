import { useQuery } from '@tanstack/react-query'
import { Link, useBlocker, useNavigate } from '@tanstack/react-router'
import { Plus, RotateCcw, SearchX, Sparkles } from 'lucide-react'
import { useRef, useState } from 'react'
import { errorMessage, isApiError } from '@/shared/api/errors'
import type { PortfolioResponse, VersionResponse } from '@/shared/api/contract'
import { ConfirmDialog } from '@/shared/components/elements/ConfirmDialog'
import { EmptyState } from '@/shared/components/elements/EmptyState'
import { OptionCards } from '@/shared/components/elements/OptionCards'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import { PageHeader } from '@/shared/components/elements/PageHeader'
import { PageSkeleton } from '@/shared/components/elements/Skeletons'
import { formatKzt } from '@/shared/finance/format'
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue'
import { useIdempotencyKey } from '@/shared/hooks/useIdempotencyKey'
import { useSessionState } from '@/shared/hooks/useSessionState'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { Checkbox } from '@/shared/components/ui/checkbox'
import { Input } from '@/shared/components/ui/input'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { instrumentQuery } from '@/modules/market'
import {
	addAsset,
	cashOf,
	draftFromPortfolio,
	draftFromVersion,
	isDirty,
	removeAsset,
	restoreAsset,
	setWeight,
	toRequest,
	totalOf,
	validate,
	type ScenarioDraft,
} from '../../lib/scenario'
import { useSaveScenario } from '../../queries/mutations'
import {
	usePortfolio,
	useScenarioImpact,
	useVersion,
} from '../../queries/queries'
import { AddAssetSheet, RemoveAssetSheet } from './AssetSheets'
import { ImpactPanel } from './ImpactPanel'
import { ScenarioTable } from './ScenarioTable'

type WeightFunding = 'cash' | 'rebalance'

export function ScenarioEditor({
	portfolioId,
	addTicker,
	fromVersionId,
}: {
	portfolioId: string
	addTicker?: string
	fromVersionId?: string
}) {
	const portfolio = usePortfolio(portfolioId)
	const source = useVersion(fromVersionId ?? null)
	if (portfolio.isPending || (fromVersionId && source.isPending))
		return <PageSkeleton />
	if (portfolio.isError)
		return isApiError(portfolio.error) && portfolio.error.status === 404 ? (
			<EmptyState
				icon={SearchX}
				title="Портфель не найден"
				action={
					<Button asChild>
						<Link to="/portfolios">К списку портфелей</Link>
					</Button>
				}
			/>
		) : (
			<ErrorState
				error={portfolio.error}
				onRetry={() => void portfolio.refetch()}
			/>
		)
	if (portfolio.data.status === 'ARCHIVED')
		return (
			<EmptyState
				icon={SearchX}
				title="Портфель в архиве"
				description="Состав архивного портфеля нельзя изменить."
				action={
					<Button asChild>
						<Link
							to="/portfolios/$portfolioId"
							params={{ portfolioId }}
						>
							К портфелю
						</Link>
					</Button>
				}
			/>
		)
	return (
		<Editor
			key={`${portfolio.data.version_id}-${fromVersionId ?? ''}`}
			portfolio={portfolio.data}
			addTicker={addTicker}
			restoreFrom={
				source.data && source.data.portfolio_id === portfolioId
					? source.data
					: undefined
			}
		/>
	)
}

function Editor({
	portfolio,
	addTicker,
	restoreFrom,
}: {
	restoreFrom?: VersionResponse
	portfolio: PortfolioResponse
	addTicker?: string
}) {
	const navigate = useNavigate()
	const [stored, setDraft] = useSessionState<ScenarioDraft | null>(
		`scenario.${portfolio.id}`,
		null,
	)
	// Черновик от другой версии устарел: портфель успели изменить.
	const draft =
		stored &&
		stored.baseVersionId === portfolio.version_id &&
		stored.restoredFrom === restoreFrom?.id
			? stored
			: restoreFrom
				? draftFromVersion(portfolio, restoreFrom)
				: draftFromPortfolio(portfolio)
	const update = (next: (current: ScenarioDraft) => ScenarioDraft) =>
		setDraft(next(draft))

	const [funding, setFunding] = useState<WeightFunding>('rebalance')
	const [addOpen, setAddOpen] = useState(Boolean(addTicker))
	const [removeTicker, setRemoveTicker] = useState<string | null>(null)
	const [saveOpen, setSaveOpen] = useState(false)
	const [reason, setReason] = useState('')
	const [acceptBreach, setAcceptBreach] = useState(false)
	const idempotency = useIdempotencyKey()
	const save = useSaveScenario(portfolio.id)
	const preset = useQuery({
		...instrumentQuery(addTicker ?? ''),
		enabled: Boolean(addTicker),
	})

	const dirty = isDirty(draft)
	const issues = validate(draft)
	const request = dirty && issues.length === 0 ? toRequest(draft) : null
	const debounced = useDebouncedValue(request, 350)
	const impact = useScenarioImpact(portfolio.id, debounced)
	const stale =
		impact.isFetching || JSON.stringify(debounced) !== JSON.stringify(request)

	// После сохранения уход со страницы не блокируется: черновик уже стал версией.
	const saved = useRef(false)
	const guard = () => isDirty(draft) && !saved.current
	const blocker = useBlocker({
		shouldBlockFn: guard,
		enableBeforeUnload: guard,
		withResolver: true,
	})

	const reset = () => setDraft(null)
	const backTo = {
		to: '/portfolios/$portfolioId',
		params: { portfolioId: portfolio.id },
	} as const
	const conflict =
		impact.error && isApiError(impact.error) && impact.error.status === 409

	const submit = () => {
		if (!request) return
		save.mutate(
			{
				body: {
					...request,
					reason: reason.trim() || null,
					accept_limit_breach: acceptBreach,
				},
				idempotencyKey: idempotency.key,
			},
			{
				onSuccess: () => {
					saved.current = true
					setDraft(null)
					setSaveOpen(false)
					void navigate({ ...backTo, search: { tab: 'history' } })
				},
				onError: () => idempotency.renew(),
			},
		)
	}

	const data = impact.data && request ? impact.data : null
	const breach = data ? !data.within_limits : false

	return (
		<div className="flex flex-col gap-6">
			<PageHeader
				backTo={backTo}
				title={
					restoreFrom
						? `Восстановление состава версии ${restoreFrom.version}`
						: 'Изменение состава'
				}
				description={
					restoreFrom
						? `${portfolio.name}. Доли версии ${restoreFrom.version} применены к текущей стоимости. История не меняется: сохранение создаст версию ${portfolio.version + 1}.`
						: `${portfolio.name}, версия ${portfolio.version}. Портфель не изменится, пока вы не сохраните новую версию.`
				}
			/>

			<div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
				<section
					aria-label="Состав сценария"
					className="flex min-w-0 flex-col gap-4"
				>
					<div className="flex flex-wrap items-center justify-between gap-3">
						<div className="flex flex-col">
							<span className="text-xs text-muted-foreground">
								Стоимость после изменения
							</span>
							<span className="tabular text-title font-semibold">
								{formatKzt(totalOf(draft))}
							</span>
						</div>
						<div className="flex gap-2">
							{dirty && (
								<Button
									variant="ghost"
									onClick={reset}
								>
									<RotateCcw />
									Сбросить
								</Button>
							)}
							<Button onClick={() => setAddOpen(true)}>
								<Plus />
								Добавить актив
							</Button>
						</div>
					</div>

					<ScenarioTableSection
						draft={draft}
						funding={funding}
						onFunding={setFunding}
						onChange={update}
						onRemove={setRemoveTicker}
					/>

					{issues.map((issue) => (
						<Alert
							key={issue.message}
							variant="negative"
						>
							<AlertDescription>{issue.message}</AlertDescription>
						</Alert>
					))}
				</section>

				<aside
					aria-label="Оценка последствий"
					className="flex flex-col gap-4 rounded-lg border bg-card p-4 lg:sticky lg:top-4"
				>
					<div className="flex items-baseline justify-between gap-2">
						<h2 className="font-semibold">Последствия изменения</h2>
						<span
							aria-live="polite"
							className="text-xs text-muted-foreground"
						>
							{request && stale ? 'Пересчёт…' : ''}
						</span>
					</div>

					{!dirty ? (
						<p className="text-sm text-muted-foreground">
							Измените доли, добавьте или исключите актив. Здесь появится
							сравнение показателей до и после — до сохранения.
						</p>
					) : issues.length > 0 ? (
						<p className="text-sm text-muted-foreground">
							Исправьте ошибку в составе, чтобы оценить последствия.
						</p>
					) : conflict ? (
						<Alert variant="negative">
							<AlertDescription className="flex flex-col gap-2">
								{errorMessage(impact.error)}
								<Button
									size="sm"
									variant="outline"
									onClick={reset}
								>
									Начать заново
								</Button>
							</AlertDescription>
						</Alert>
					) : impact.isError ? (
						<ErrorState
							error={impact.error}
							onRetry={() => void impact.refetch()}
						/>
					) : data ? (
						<ImpactPanel
							impact={data}
							stale={stale}
						/>
					) : (
						<div className="flex flex-col gap-3">
							<Skeleton className="h-16" />
							<Skeleton className="h-24" />
							<Skeleton className="h-40" />
						</div>
					)}

					<div className="flex flex-col gap-2 border-t pt-4">
						<Button
							disabled={!data || stale}
							onClick={() => {
								setAcceptBreach(false)
								setSaveOpen(true)
							}}
						>
							{breach
								? 'Сохранить как собственный сценарий'
								: 'Сохранить новой версией'}
						</Button>
						{breach && (
							<Button
								variant="outline"
								asChild
							>
								<Link
									to="/portfolios/$portfolioId/optimize"
									params={{ portfolioId: portfolio.id }}
								>
									<Sparkles />
									Подобрать допустимый состав
								</Link>
							</Button>
						)}
						<Button
							variant="ghost"
							asChild
						>
							<Link {...backTo}>Отменить</Link>
						</Button>
					</div>
				</aside>
			</div>

			<AddAssetSheet
				key={`add-${addOpen}-${preset.data?.ticker ?? ''}`}
				open={addOpen}
				onOpenChange={setAddOpen}
				draft={draft}
				initialInstrument={preset.data ?? null}
				onAdd={(input) => update((current) => addAsset(current, input))}
			/>
			<RemoveAssetSheet
				key={`remove-${removeTicker ?? ''}`}
				ticker={removeTicker}
				draft={draft}
				onOpenChange={(open) => !open && setRemoveTicker(null)}
				onRemove={(ticker, freed) =>
					update((current) => removeAsset(current, ticker, freed))
				}
			/>

			<ConfirmDialog
				open={saveOpen}
				onOpenChange={setSaveOpen}
				title={`Сохранить версию ${portfolio.version + 1}?`}
				confirmLabel={breach ? 'Сохранить как собственный' : 'Сохранить версию'}
				pending={save.isPending || (breach && !acceptBreach)}
				onConfirm={submit}
				description={
					<span className="flex flex-col gap-3 text-left">
						<span>
							Текущая версия и история наблюдения сохранятся. Дальнейшая оценка
							пойдёт по новому составу.
							{data &&
								Number(data.additional_capital_kzt) > 0 &&
								` Довнесение ${formatKzt(data.additional_capital_kzt)} не будет считаться доходом.`}
						</span>
						<label className="flex flex-col gap-1.5 text-foreground">
							<span className="text-sm">Причина изменения, необязательно</span>
							<Input
								value={reason}
								maxLength={200}
								onChange={(event) => setReason(event.target.value)}
								placeholder="Например, снизить долю технологий"
							/>
						</label>
						{breach && (
							<label className="flex items-start gap-2 rounded-md border border-negative/40 bg-negative-soft/50 p-3 text-foreground">
								<Checkbox
									checked={acceptBreach}
									onCheckedChange={(value) => setAcceptBreach(value === true)}
									className="mt-0.5"
								/>
								<span className="text-sm">
									Понимаю, что оценочная потеря выше моей допустимой. Версия
									будет помечена как собственный сценарий, а не рекомендация
									системы.
								</span>
							</label>
						)}
						{save.isError && (
							<span className="text-sm text-negative">
								{errorMessage(save.error)}
							</span>
						)}
					</span>
				}
			/>

			<ConfirmDialog
				open={blocker.status === 'blocked'}
				onOpenChange={(open) => !open && blocker.reset?.()}
				title="Уйти без сохранения?"
				description="Изменения состава не сохранены. Черновик останется в этой вкладке браузера, пока вы её не закроете."
				confirmLabel="Уйти"
				onConfirm={() => blocker.proceed?.()}
			/>
		</div>
	)
}

function ScenarioTableSection({
	draft,
	funding,
	onFunding,
	onChange,
	onRemove,
}: {
	draft: ScenarioDraft
	funding: WeightFunding
	onFunding: (value: WeightFunding) => void
	onChange: (next: (current: ScenarioDraft) => ScenarioDraft) => void
	onRemove: (ticker: string) => void
}) {
	const cash = Math.max(cashOf(draft), 0)
	return (
		<>
			<ScenarioTable
				draft={draft}
				onWeight={(ticker, value) =>
					onChange((current) => setWeight(current, ticker, value, funding))
				}
				onRemove={onRemove}
				onRestore={(ticker) =>
					onChange((current) => restoreAsset(current, ticker))
				}
				onExtraCapital={(value) =>
					onChange((current) => ({
						...current,
						extraCapital: Math.max(value, 0),
					}))
				}
			/>
			<details className="group rounded-lg border bg-card px-4 py-3 text-sm">
				<summary className="cursor-pointer list-none font-medium marker:hidden">
					Как пересчитываются доли
					<span className="ml-2 text-xs font-normal text-muted-foreground">
						{funding === 'rebalance'
							? 'за счёт остальных позиций'
							: 'за счёт свободных средств'}
					</span>
				</summary>
				<div className="mt-3">
					<OptionCards
						label="Как пересчитываются доли"
						value={funding}
						onChange={onFunding}
						options={[
							{
								value: 'rebalance',
								label: 'За счёт остальных позиций',
								text: 'Когда доля растёт, остальные позиции пропорционально уменьшаются, и наоборот.',
							},
							{
								value: 'cash',
								label: 'За счёт свободных средств',
								text: `Рост доли оплачивается свободными средствами (сейчас ${formatKzt(cash)}), а уменьшение их пополняет.`,
							},
						]}
					/>
				</div>
			</details>
		</>
	)
}
