import { Link, useBlocker, useNavigate } from '@tanstack/react-router'
import { CircleAlert, FileUp, Plus, Trash2, TriangleAlert } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import type {
	HoldingRowResponse,
	HoldingsAssessmentResponse,
} from '@/shared/api/contract'
import { errorMessage } from '@/shared/api/errors'
import { ConfirmDialog } from '@/shared/components/elements/ConfirmDialog'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import { NumberInput } from '@/shared/components/elements/NumberInput'
import { PageHeader } from '@/shared/components/elements/PageHeader'
import { Segmented } from '@/shared/components/elements/Segmented'
import { Change } from '@/shared/finance/Change'
import { MetricHint } from '@/shared/finance/MetricHint'
import {
	formatDate,
	formatKzt,
	formatPercent,
	formatShare,
} from '@/shared/finance/format'
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue'
import { useIdempotencyKey } from '@/shared/hooks/useIdempotencyKey'
import { useSessionState } from '@/shared/hooks/useSessionState'
import { cn } from '@/shared/lib/cn'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Skeleton } from '@/shared/components/ui/skeleton'
import {
	emptyDraft,
	emptyRow,
	isTouched,
	toHoldingsRequest,
	type HoldingDraft,
	type HoldingsDraft,
} from '../../lib/holdings'
import { useSaveHoldings } from '../../queries/mutations'
import { useHoldingsAssessment } from '../../queries/queries'
import { ReactionList } from '../scenario/ImpactPanel'

const MAX_ROWS = 40
const currencies = [
	{ value: 'USD', label: '$' },
	{ value: 'KZT', label: '₸' },
] as const

type AfterSave = 'view' | 'edit' | 'optimize'

/** Flow 5: ручной ввод активов, которыми пользователь уже владеет, и их оценка. */
export function HoldingsForm() {
	const navigate = useNavigate()
	const [draft, setDraft] = useSessionState<HoldingsDraft>(
		'holdings',
		emptyDraft(),
	)
	const save = useSaveHoldings()
	const idempotency = useIdempotencyKey()
	const saved = useRef(false)
	const [confirmIssues, setConfirmIssues] = useState(false)

	const { request, filled } = toHoldingsRequest(draft)
	const debounced = useDebouncedValue(request, 400)
	const assessment = useHoldingsAssessment(debounced)
	const stale =
		assessment.isFetching ||
		JSON.stringify(debounced) !== JSON.stringify(request)
	const data = request ? assessment.data : undefined
	const rowResult = (row: HoldingDraft) => {
		const index = filled.indexOf(row)
		return index >= 0 && data && !stale ? data.rows[index] : undefined
	}

	const touched = isTouched(draft)
	const guard = () => isTouched(draft) && !saved.current
	const blocker = useBlocker({
		shouldBlockFn: guard,
		enableBeforeUnload: guard,
		withResolver: true,
	})

	const updateRow = (key: string, patch: Partial<HoldingDraft>) =>
		setDraft({
			...draft,
			rows: draft.rows.map((row) =>
				row.key === key ? { ...row, ...patch } : row,
			),
		})
	const removeRow = (key: string) =>
		setDraft({
			...draft,
			rows:
				draft.rows.length > 1
					? draft.rows.filter((row) => row.key !== key)
					: [emptyRow()],
		})

	const incomplete = draft.rows.filter(
		(row) =>
			!filled.includes(row) &&
			(row.ticker || row.quantity !== null || row.avgPrice !== null),
	).length
	const warnings =
		data?.rows.filter((row) => row.issue && !row.blocking).length ?? 0
	const canSave =
		Boolean(data?.can_save) &&
		!stale &&
		incomplete === 0 &&
		draft.name.trim() !== ''

	const submit = (after: AfterSave) => {
		if (!request || !canSave) return
		save.mutate(
			{
				body: { ...request, name: draft.name.trim() },
				idempotencyKey: idempotency.key,
			},
			{
				onSuccess: (portfolio) => {
					saved.current = true
					setDraft(emptyDraft())
					const params = { portfolioId: portfolio.id }
					if (after === 'edit')
						void navigate({ to: '/portfolios/$portfolioId/edit', params })
					else if (after === 'optimize')
						void navigate({ to: '/portfolios/$portfolioId/optimize', params })
					else void navigate({ to: '/portfolios/$portfolioId', params })
				},
				onError: () => idempotency.renew(),
			},
		)
	}

	return (
		<div className="flex flex-col gap-6">
			<PageHeader
				backTo={{ to: '/portfolios' }}
				title="Мои существующие активы"
				description="Внесите бумаги, которые у вас уже есть. Система посчитает текущую стоимость, риск и сравнит с вашим профилем. Сделки не совершаются."
				actions={
					<Button
						variant="outline"
						asChild
					>
						<Link to="/portfolios/import">
							<FileUp />
							Загрузить CSV
						</Link>
					</Button>
				}
			/>

			<div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
				<section
					aria-label="Позиции"
					className="flex min-w-0 flex-col gap-4"
				>
					<ul className="flex flex-col gap-3">
						{draft.rows.map((row, index) => (
							<HoldingRow
								key={row.key}
								row={row}
								number={index + 1}
								result={rowResult(row)}
								onChange={(patch) => updateRow(row.key, patch)}
								onRemove={() => removeRow(row.key)}
							/>
						))}
					</ul>
					<div className="flex flex-wrap gap-2">
						<Button
							variant="outline"
							disabled={draft.rows.length >= MAX_ROWS}
							onClick={() =>
								setDraft({ ...draft, rows: [...draft.rows, emptyRow()] })
							}
						>
							<Plus />
							Добавить позицию
						</Button>
						{touched && (
							<Button
								variant="ghost"
								className="text-muted-foreground"
								onClick={() => setDraft(emptyDraft())}
							>
								Очистить форму
							</Button>
						)}
					</div>

					<div className="grid gap-4 rounded-lg border bg-card p-4 sm:grid-cols-2">
						<label className="flex flex-col gap-1.5">
							<span className="text-sm font-medium">Свободные средства</span>
							<NumberInput
								value={draft.cash}
								onChange={(cash) => setDraft({ ...draft, cash })}
								unit="₸"
								placeholder="0"
							/>
							<span className="text-xs text-muted-foreground">
								Деньги для дополнительных покупок. Без риска и без дохода.
							</span>
						</label>
						<label className="flex flex-col gap-1.5">
							<span className="text-sm font-medium">Название портфеля</span>
							<Input
								value={draft.name}
								maxLength={60}
								onChange={(event) =>
									setDraft({ ...draft, name: event.target.value })
								}
								aria-invalid={draft.name.trim() === '' || undefined}
							/>
							{draft.name.trim() === '' && (
								<span className="text-xs text-negative">Введите название</span>
							)}
						</label>
					</div>
				</section>

				<aside
					aria-label="Оценка портфеля"
					className="flex flex-col gap-4 rounded-lg border bg-card p-4 lg:sticky lg:top-4"
				>
					<div className="flex items-baseline justify-between gap-2">
						<h2 className="font-semibold">Оценка портфеля</h2>
						<span
							aria-live="polite"
							className="text-xs text-muted-foreground"
						>
							{request && stale ? 'Пересчёт…' : ''}
						</span>
					</div>
					{!request ? (
						<p className="text-sm text-muted-foreground">
							Заполните тикер, количество и среднюю цену хотя бы одной позиции.
							Оценка появится сразу.
						</p>
					) : assessment.isError ? (
						<ErrorState
							error={assessment.error}
							onRetry={() => void assessment.refetch()}
						/>
					) : data ? (
						<AssessmentView
							data={data}
							stale={stale}
						/>
					) : (
						<div className="flex flex-col gap-3">
							<Skeleton className="h-20" />
							<Skeleton className="h-32" />
						</div>
					)}

					{incomplete > 0 && (
						<p className="text-xs text-warning">
							{incomplete === 1
								? 'Одна строка заполнена не полностью.'
								: `Строк заполнено не полностью: ${incomplete}.`}{' '}
							Допишите или удалите её, чтобы сохранить.
						</p>
					)}
					{save.isError && (
						<Alert variant="negative">
							<AlertDescription>{errorMessage(save.error)}</AlertDescription>
						</Alert>
					)}

					<div className="flex flex-col gap-2 border-t pt-4">
						<Button
							disabled={!canSave || save.isPending}
							onClick={() =>
								warnings ? setConfirmIssues(true) : submit('view')
							}
						>
							Сохранить портфель
						</Button>
						<div className="grid grid-cols-2 gap-2">
							<Button
								variant="outline"
								disabled={!canSave || save.isPending}
								onClick={() => submit('edit')}
							>
								Изменить состав
							</Button>
							<Button
								variant="outline"
								disabled={!canSave || save.isPending}
								onClick={() => submit('optimize')}
							>
								Оптимизировать
							</Button>
						</div>
						<p className="text-xs text-muted-foreground">
							Изменение и оптимизация открываются после сохранения: исходный
							состав останется первой версией.
						</p>
					</div>
				</aside>
			</div>

			<ConfirmDialog
				open={confirmIssues}
				onOpenChange={setConfirmIssues}
				title="Сохранить с предупреждениями?"
				description={`В ${warnings} строк(е) есть предупреждения: проверьте цену и валюту. Сохранить портфель как есть?`}
				confirmLabel="Сохранить"
				onConfirm={() => submit('view')}
			/>
			<ConfirmDialog
				open={blocker.status === 'blocked'}
				onOpenChange={(open) => !open && blocker.reset?.()}
				title="Уйти без сохранения?"
				description="Введённые позиции не сохранены. Они останутся в этой вкладке браузера, пока вы её не закроете."
				confirmLabel="Уйти"
				onConfirm={() => blocker.proceed?.()}
			/>
		</div>
	)
}

function HoldingRow({
	row,
	number,
	result,
	onChange,
	onRemove,
}: {
	row: HoldingDraft
	number: number
	result: HoldingRowResponse | undefined
	onChange: (patch: Partial<HoldingDraft>) => void
	onRemove: () => void
}) {
	const id = `holding-${row.key}`
	const issueId = `${id}-issue`
	const blocking = result?.blocking
	return (
		<li
			className={cn(
				'flex flex-col gap-3 rounded-lg border bg-card p-4',
				blocking && 'border-negative/50',
				result?.issue && !blocking && 'border-warning/50',
			)}
		>
			<div className="flex items-center justify-between gap-2">
				<span className="text-sm font-medium">
					Позиция {number}
					{result?.name && (
						<span className="ml-2 font-normal text-muted-foreground">
							{result.name}
						</span>
					)}
				</span>
				<Button
					variant="ghost"
					size="icon-sm"
					aria-label={`Удалить позицию ${number}`}
					onClick={onRemove}
				>
					<Trash2 />
				</Button>
			</div>
			<div className="grid grid-cols-2 gap-3 md:grid-cols-[7rem_1fr_1fr_auto_10rem]">
				<label className="flex flex-col gap-1.5">
					<span className="text-xs text-muted-foreground">Тикер</span>
					<Input
						id={`${id}-ticker`}
						value={row.ticker}
						maxLength={12}
						autoCapitalize="characters"
						spellCheck={false}
						placeholder="AAPL"
						onChange={(event) =>
							onChange({ ticker: event.target.value.toUpperCase() })
						}
						aria-invalid={result?.issue === 'UNKNOWN_TICKER' || undefined}
						aria-describedby={result?.issue ? issueId : undefined}
						className="uppercase"
					/>
				</label>
				<label className="flex flex-col gap-1.5">
					<span className="text-xs text-muted-foreground">Количество, шт.</span>
					<NumberInput
						value={row.quantity}
						allowDecimal
						placeholder="10"
						onChange={(quantity) => onChange({ quantity })}
						aria-invalid={result?.issue === 'INVALID_QUANTITY' || undefined}
					/>
				</label>
				<label className="flex flex-col gap-1.5">
					<span className="text-xs text-muted-foreground">
						Средняя цена за 1 шт.
					</span>
					<NumberInput
						value={row.avgPrice}
						allowDecimal
						unit={row.currency === 'USD' ? '$' : '₸'}
						placeholder={row.currency === 'USD' ? '180' : '85 000'}
						onChange={(avgPrice) => onChange({ avgPrice })}
						aria-invalid={
							result?.issue === 'INVALID_PRICE' ||
							result?.issue === 'PRICE_FAR_FROM_MARKET' ||
							undefined
						}
					/>
				</label>
				<div className="flex flex-col gap-1.5">
					<span className="text-xs text-muted-foreground">Валюта</span>
					<Segmented
						label={`Валюта цены, позиция ${number}`}
						value={row.currency}
						options={currencies}
						onChange={(currency) => onChange({ currency })}
					/>
				</div>
				<label className="flex flex-col gap-1.5">
					<span className="text-xs text-muted-foreground">
						Дата покупки, необязательно
					</span>
					<Input
						type="date"
						value={row.purchasedOn}
						max={new Date().toISOString().slice(0, 10)}
						onChange={(event) => onChange({ purchasedOn: event.target.value })}
						aria-invalid={result?.issue === 'FUTURE_DATE' || undefined}
					/>
				</label>
			</div>
			{result?.issue_text && (
				<p
					id={issueId}
					className={cn(
						'flex items-start gap-2 text-xs',
						blocking ? 'text-negative' : 'text-warning',
					)}
				>
					{blocking ? (
						<CircleAlert className="mt-px size-3.5 shrink-0" />
					) : (
						<TriangleAlert className="mt-px size-3.5 shrink-0" />
					)}
					{result.issue_text}
				</p>
			)}
			{result && !blocking && result.value_kzt && (
				<p className="flex flex-wrap gap-x-4 gap-y-1 tabular text-xs text-muted-foreground">
					<span>
						Сейчас{' '}
						<span className="text-foreground">
							{formatKzt(result.value_kzt)}
						</span>
					</span>
					<span>Куплено на {formatKzt(result.cost_kzt)}</span>
					<span>
						<Change
							percent={result.pnl_pct}
							amountKzt={result.pnl_kzt}
							hideIcon
						/>
					</span>
					<span>доля {formatShare(result.weight)}</span>
				</p>
			)}
		</li>
	)
}

const fitLabel = {
	WITHIN: { text: 'Соответствует профилю', tone: 'text-positive' },
	NEAR: { text: 'Близко к лимиту', tone: 'text-warning' },
	ABOVE: { text: 'Выше допустимой потери', tone: 'text-negative' },
	UNKNOWN: { text: 'Не оценено', tone: 'text-muted-foreground' },
} as const

function AssessmentView({
	data,
	stale,
}: {
	data: HoldingsAssessmentResponse
	stale: boolean
}) {
	const shot = data.snapshot
	const fit = fitLabel[shot.limit_status]
	return (
		<div
			className="flex flex-col gap-4 transition-opacity duration-(--duration-base) data-[stale=true]:opacity-60"
			data-stale={stale}
			aria-busy={stale}
		>
			<dl className="grid grid-cols-1 gap-px overflow-hidden rounded-md border bg-border">
				<div className="flex flex-col gap-1 bg-card p-3">
					<dt className="text-xs text-muted-foreground">Текущая стоимость</dt>
					<dd className="tabular text-title font-semibold">
						{formatKzt(data.value_kzt)}
					</dd>
				</div>
				<div className="flex flex-col gap-1 bg-card p-3">
					<dt className="text-xs text-muted-foreground">Результат с покупки</dt>
					<dd className="text-sm">
						{data.pnl_kzt === null ? (
							'—'
						) : (
							<Change
								percent={data.pnl_pct}
								amountKzt={data.pnl_kzt}
							/>
						)}
					</dd>
					<dd className="text-xs text-subtle-foreground">
						вложено {formatKzt(data.cost_kzt)}
					</dd>
				</div>
			</dl>

			<table className="w-full text-sm">
				<caption className="sr-only">Показатели портфеля</caption>
				<tbody className="divide-y">
					<Row
						label={
							<MetricHint term="expectedReturn">
								Ожидаемая доходность
							</MetricHint>
						}
						value={
							shot.metrics?.expected_return_pct
								? `≈ ${formatPercent(shot.metrics.expected_return_pct.mid, { signed: true })}`
								: '—'
						}
						className="text-estimate"
					/>
					<Row
						label={<MetricHint term="cvar95">Оценочный риск</MetricHint>}
						value={formatPercent(shot.metrics?.cvar_95_pct ?? null)}
					/>
					<Row
						label={<MetricHint term="riskLimit">Допустимая потеря</MetricHint>}
						value={formatPercent(data.max_loss_pct)}
					/>
					<Row
						label="Соответствие профилю"
						value={fit.text}
						className={fit.tone}
					/>
					<Row
						label={
							<MetricHint term="concentration">Крупнейшая позиция</MetricHint>
						}
						value={
							shot.top_ticker
								? `${shot.top_ticker}, ${formatPercent(shot.top_weight_pct)}`
								: '—'
						}
					/>
					<Row
						label={
							<MetricHint term="diversification">Диверсификация</MetricHint>
						}
						value={shot.effective_positions.toLocaleString('ru-RU')}
					/>
				</tbody>
			</table>
			<p className="text-xs text-subtle-foreground">
				Доходность и риск — оценки модели за {data.horizon_months} мес. Цены на{' '}
				{formatDate(data.as_of)}
			</p>
			<ReactionList
				title="Заключение"
				items={data.findings}
			/>
		</div>
	)
}

function Row({
	label,
	value,
	className,
}: {
	label: ReactNode
	value: string
	className?: string
}) {
	return (
		<tr>
			<th
				scope="row"
				className="py-2 pr-2 text-left text-xs font-normal text-muted-foreground"
			>
				{label}
			</th>
			<td className={cn('py-2 text-right tabular font-medium', className)}>
				{value}
			</td>
		</tr>
	)
}
