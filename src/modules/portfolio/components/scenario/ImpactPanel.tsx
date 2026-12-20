import {
	ArrowDownRight,
	ArrowUpRight,
	CircleAlert,
	CircleCheck,
	CircleMinus,
	CircleSlash,
	Info,
	Scale,
	type LucideIcon,
} from 'lucide-react'
import type { ReactNode } from 'react'
import type {
	ScenarioImpactResponse,
	ScenarioReactionResponse,
	ScenarioSnapshotResponse,
} from '@/shared/api/contract'
import type { GlossaryTerm } from '@/shared/finance/glossary'
import { MetricHint } from '@/shared/finance/MetricHint'
import {
	formatDate,
	formatKzt,
	formatPercent,
	formatShare,
} from '@/shared/finance/format'
import { formatPoints } from '@/shared/finance/DepositExpectation'
import { cn } from '@/shared/lib/cn'
import { Badge } from '@/shared/components/ui/badge'

const verdictMeta: Record<
	ScenarioImpactResponse['verdict'],
	{ title: string; text: string; icon: LucideIcon; tone: string }
> = {
	IMPROVES: {
		title: 'Изменение улучшает показатели',
		text: 'Оценка модели лучше по доходности, риску или диверсификации и ничего не ухудшает.',
		icon: CircleCheck,
		tone: 'border-positive/40 bg-positive-soft/60 text-positive',
	},
	WORSENS: {
		title: 'Изменение ухудшает показатели',
		text: 'Оценка модели хуже исходного состава. Можно продолжить редактирование или сохранить как собственный сценарий.',
		icon: CircleAlert,
		tone: 'border-negative/40 bg-negative-soft/60 text-negative',
	},
	MIXED: {
		title: 'Есть и плюсы, и минусы',
		text: 'Часть показателей улучшается, часть ухудшается. Сравните их ниже.',
		icon: Scale,
		tone: 'border-warning/40 bg-warning-soft/60 text-warning',
	},
	NEUTRAL: {
		title: 'Заметных изменений нет',
		text: 'Показатели почти не изменились.',
		icon: CircleMinus,
		tone: 'border-border bg-muted text-muted-foreground',
	},
	INSUFFICIENT_DATA: {
		title: 'Достоверная оценка невозможна',
		text: 'Для части активов не хватает истории цен. Показатели ниже неполные.',
		icon: CircleSlash,
		tone: 'border-warning/40 bg-warning-soft/60 text-warning',
	},
}

const reactionIcon: Record<
	ScenarioReactionResponse['tone'],
	{ icon: LucideIcon; tone: string; label: string }
> = {
	POSITIVE: { icon: ArrowUpRight, tone: 'text-positive', label: 'Улучшение' },
	NEGATIVE: { icon: ArrowDownRight, tone: 'text-negative', label: 'Ухудшение' },
	CRITICAL: { icon: CircleAlert, tone: 'text-negative', label: 'Важно' },
	NEUTRAL: { icon: Info, tone: 'text-muted-foreground', label: 'К сведению' },
}

interface Row {
	label: ReactNode
	before: number | null
	after: number | null
	format: (value: number | null) => string
	/** Какое направление считается улучшением. */
	better: 'up' | 'down' | 'none'
	estimate?: boolean
}

function deltaTone(row: Row) {
	if (row.before === null || row.after === null || row.better === 'none')
		return ''
	const delta = row.after - row.before
	if (Math.abs(delta) < 0.05) return 'text-muted-foreground'
	const good = row.better === 'up' ? delta > 0 : delta < 0
	return good ? 'text-positive' : 'text-negative'
}

function hint(term: GlossaryTerm, label: string) {
	return <MetricHint term={term}>{label}</MetricHint>
}

function rows(impact: ScenarioImpactResponse): Row[] {
	const { before, after } = impact
	const pct = (value: number | null) => formatPercent(value)
	return [
		{
			label: hint('expectedReturn', 'Ожидаемая доходность'),
			before: before.metrics?.expected_return_pct?.mid ?? null,
			after: after.metrics?.expected_return_pct?.mid ?? null,
			format: (value) => formatPercent(value, { signed: true }),
			better: 'up',
			estimate: true,
		},
		{
			label: hint('cvar95', 'Оценочный риск'),
			before: before.metrics?.cvar_95_pct ?? null,
			after: after.metrics?.cvar_95_pct ?? null,
			format: pct,
			better: 'down',
			estimate: true,
		},
		{
			label: hint('riskLimit', 'Допустимая потеря'),
			before: impact.max_loss_pct,
			after: impact.max_loss_pct,
			format: pct,
			better: 'none',
		},
		{
			label: hint('volatility', 'Волатильность'),
			before: before.metrics?.volatility_pct ?? null,
			after: after.metrics?.volatility_pct ?? null,
			format: pct,
			better: 'down',
			estimate: true,
		},
		{
			label: hint('concentration', 'Крупнейшая позиция'),
			before: before.top_weight_pct,
			after: after.top_weight_pct,
			format: pct,
			better: 'down',
		},
		{
			label: hint('diversification', 'Диверсификация'),
			before: before.effective_positions,
			after: after.effective_positions,
			format: (value) => (value === null ? '—' : value.toLocaleString('ru-RU')),
			better: 'up',
		},
		{
			label: 'Количество активов',
			before: before.positions_count,
			after: after.positions_count,
			format: (value) => (value === null ? '—' : String(value)),
			better: 'none',
		},
	]
}

function Headline({ impact }: { impact: ScenarioImpactResponse }) {
	const before = impact.before.metrics?.expected_return_pct?.mid
	const after = impact.after.metrics?.expected_return_pct?.mid
	const delta =
		before !== undefined && after !== undefined ? after - before : null
	return (
		<div className="grid grid-cols-2 gap-px overflow-hidden rounded-md border bg-border">
			<div className="flex flex-col gap-1 bg-card p-3">
				<span className="text-xs text-muted-foreground">Текущий портфель</span>
				<span className="tabular text-title font-semibold text-estimate">
					{before === undefined ? '—' : `≈ ${formatPercent(before)}`}
				</span>
				<span className="text-xs text-subtle-foreground">
					ожидаемая доходность
				</span>
			</div>
			<div className="flex flex-col gap-1 bg-card p-3">
				<span className="text-xs text-muted-foreground">После изменения</span>
				<span className="tabular text-title font-semibold text-estimate">
					{after === undefined ? '—' : `≈ ${formatPercent(after)}`}
				</span>
				<span
					className={cn(
						'tabular text-xs',
						delta === null
							? 'text-subtle-foreground'
							: delta > 0.05
								? 'text-positive'
								: delta < -0.05
									? 'text-negative'
									: 'text-muted-foreground',
					)}
				>
					{delta === null ? 'нет оценки' : `${formatPoints(delta)} п. п.`}
				</span>
			</div>
		</div>
	)
}

function AllocationCompare({ impact }: { impact: ScenarioImpactResponse }) {
	const items = impact.changes
		.filter((item) => item.before_weight > 0 || item.after_weight > 0)
		.sort((left, right) => right.after_weight - left.after_weight)
	const cashBefore =
		Number(impact.before.cash_kzt) / (Number(impact.before.value_kzt) || 1)
	const cashAfter =
		Number(impact.after.cash_kzt) / (Number(impact.after.value_kzt) || 1)
	const list = [
		...items.map((item) => ({
			key: item.ticker,
			label: item.ticker,
			before: item.before_weight,
			after: item.after_weight,
		})),
		...(cashBefore > 0.0005 || cashAfter > 0.0005
			? [
					{
						key: 'cash',
						label: 'Свободные',
						before: cashBefore,
						after: cashAfter,
					},
				]
			: []),
	]
	const max = Math.max(
		...list.flatMap((item) => [item.before, item.after]),
		0.01,
	)
	return (
		<figure className="flex flex-col gap-2">
			<figcaption className="flex items-center justify-between text-xs text-muted-foreground">
				<span>Распределение капитала</span>
				<span className="flex gap-3">
					<span className="inline-flex items-center gap-1.5">
						<span className="size-2 rounded-[2px] bg-border-strong" />
						до
					</span>
					<span className="inline-flex items-center gap-1.5">
						<span className="size-2 rounded-[2px] bg-primary" />
						после
					</span>
				</span>
			</figcaption>
			<ul className="flex flex-col gap-2">
				{list.map((item) => (
					<li
						key={item.key}
						className="grid grid-cols-[4.5rem_1fr_3.5rem] items-center gap-2 text-xs"
					>
						<span className="truncate font-medium">{item.label}</span>
						<span className="flex flex-col gap-0.5">
							<span
								className="h-1.5 rounded-full bg-border-strong transition-[width] duration-(--duration-slow)"
								style={{ width: `${(item.before / max) * 100}%` }}
							/>
							<span
								className="h-1.5 rounded-full bg-primary transition-[width] duration-(--duration-slow)"
								style={{ width: `${(item.after / max) * 100}%` }}
							/>
						</span>
						<span className="text-right tabular text-muted-foreground">
							{formatShare(item.after)}
						</span>
					</li>
				))}
			</ul>
		</figure>
	)
}

function DepositLine({
	before,
	after,
}: {
	before: ScenarioSnapshotResponse
	after: ScenarioSnapshotResponse
}) {
	const label = {
		ADVANTAGE: 'ожидается преимущество',
		UNCERTAIN: 'преимущество не гарантировано',
		NO_ADVANTAGE: 'нет ожидаемого преимущества',
	}
	if (!before.deposit || !after.deposit) return null
	return (
		<p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
			<span className="text-deposit">Против депозита:</span>
			{label[before.deposit.verdict]} →{' '}
			<span className="text-foreground">{label[after.deposit.verdict]}</span>
			<span>
				(депозит{' '}
				{formatPercent(after.deposit.deposit_return_pct, { signed: true })} за{' '}
				{after.deposit.horizon_months} мес.)
			</span>
		</p>
	)
}

/** Предварительная оценка последствий (Flow 8.4–8.5). Ничего не сохраняет. */
export function ImpactPanel({
	impact,
	stale,
}: {
	impact: ScenarioImpactResponse
	stale: boolean
}) {
	const verdict = verdictMeta[impact.verdict]
	return (
		<div
			className="flex flex-col gap-4 transition-opacity duration-(--duration-base) data-[stale=true]:opacity-60"
			data-stale={stale}
			aria-busy={stale}
		>
			<div
				role="status"
				className={cn(
					'flex items-start gap-3 rounded-md border p-3',
					verdict.tone,
				)}
			>
				<verdict.icon
					aria-hidden
					className="mt-0.5 size-5 shrink-0"
				/>
				<div className="flex flex-col gap-0.5">
					<p className="font-medium">{verdict.title}</p>
					<p className="text-sm text-foreground/80">{verdict.text}</p>
				</div>
			</div>
			{!impact.within_limits && (
				<Badge
					variant="negative"
					className="rounded-sm"
				>
					Не рекомендовано: превышена допустимая потеря
				</Badge>
			)}

			<Headline impact={impact} />

			<table className="w-full text-sm">
				<caption className="sr-only">Показатели до и после изменения</caption>
				<thead className="text-xs text-muted-foreground">
					<tr className="border-b">
						<th
							scope="col"
							className="py-2 text-left font-normal"
						>
							Показатель
						</th>
						<th
							scope="col"
							className="py-2 text-right font-normal"
						>
							До
						</th>
						<th
							scope="col"
							className="py-2 text-right font-normal"
						>
							После
						</th>
					</tr>
				</thead>
				<tbody className="divide-y">
					{rows(impact).map((row, index) => (
						<tr key={index}>
							<th
								scope="row"
								className="py-2 pr-2 text-left text-xs font-normal text-muted-foreground"
							>
								{row.label}
							</th>
							<td
								className={cn(
									'py-2 text-right tabular text-muted-foreground',
									row.estimate &&
										'decoration-estimate/60 decoration-dotted underline-offset-4',
								)}
							>
								{row.format(row.before)}
							</td>
							<td
								className={cn(
									'py-2 text-right tabular font-medium',
									deltaTone(row),
								)}
							>
								{row.format(row.after)}
							</td>
						</tr>
					))}
				</tbody>
			</table>
			<p className="text-xs text-subtle-foreground">
				Доходность, риск и волатильность — оценки модели за{' '}
				{impact.horizon_months} мес. Зелёный и красный цвет показывают, стало
				лучше или хуже. Цены на {formatDate(impact.as_of)}
			</p>

			<DepositLine
				before={impact.before}
				after={impact.after}
			/>

			<ReactionList
				title="Что меняется"
				items={impact.reactions}
			/>

			<AllocationCompare impact={impact} />

			{Number(impact.additional_capital_kzt) > 0 && (
				<p className="text-xs text-muted-foreground">
					Дополнительный капитал: {formatKzt(impact.additional_capital_kzt)}.
				</p>
			)}
		</div>
	)
}

/** Список реакций системы: значок и цвет дублируются словами для доступности. */
export function ReactionList({
	title,
	items,
}: {
	title: string
	items: ScenarioReactionResponse[]
}) {
	if (!items.length) return null
	return (
		<section
			aria-label={title}
			className="flex flex-col gap-2"
		>
			<h3 className="text-sm font-semibold">{title}</h3>
			<ul className="flex flex-col gap-2">
				{items.map((reaction) => {
					const meta = reactionIcon[reaction.tone]
					return (
						<li
							key={reaction.kind + reaction.title}
							className="flex items-start gap-2.5 rounded-md border bg-background/40 p-2.5"
						>
							<meta.icon
								aria-hidden
								className={cn('mt-0.5 size-4 shrink-0', meta.tone)}
							/>
							<span className="flex flex-col gap-0.5">
								<span className="text-sm font-medium">
									<span className="sr-only">{meta.label}: </span>
									{reaction.title}
								</span>
								<span className="text-xs text-muted-foreground">
									{reaction.text}
								</span>
							</span>
						</li>
					)
				})}
			</ul>
		</section>
	)
}
