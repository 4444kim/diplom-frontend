import type { DepositExpectationResponse } from '@/shared/api/contract'
import { Badge, type BadgeVariant } from '@/shared/components/ui/badge'
import { formatMonths, formatPercent } from './format'
import { MetricHint } from './MetricHint'

const verdictMeta: Record<
	DepositExpectationResponse['verdict'],
	{ label: string; variant: BadgeVariant; text: string }
> = {
	ADVANTAGE: {
		label: 'Ожидается преимущество',
		variant: 'positive',
		text: 'Даже нижняя граница оценки выше дохода депозита. Это оценка модели, а не гарантия: фактический результат может выйти за интервал.',
	},
	UNCERTAIN: {
		label: 'Преимущество не гарантировано',
		variant: 'warning',
		text: 'Середина оценки выше депозита, но нижняя граница ниже. Портфель может принести и больше, и меньше депозита.',
	},
	NO_ADVANTAGE: {
		label: 'Нет ожидаемого преимущества',
		variant: 'deposit',
		text: 'Средняя оценка портфеля не выше дохода депозита. При этом портфель рискованнее: его стоимость может снизиться.',
	},
}

/**
 * Ожидаемое сравнение с депозитом: интервал оценки портфеля против дохода депозита
 * на одной шкале. Отдельно от наблюдаемого сравнения, чтобы прогноз не выглядел фактом.
 */
export function DepositExpectation({
	expectation,
}: {
	expectation: DepositExpectationResponse
}) {
	const { portfolio_return_pct: range, deposit_return_pct: deposit } =
		expectation
	const meta = verdictMeta[expectation.verdict]
	const min = Math.min(range.low, deposit, 0)
	const max = Math.max(range.high, deposit)
	const pad = (max - min) * 0.08 || 1
	const lo = min - pad
	const span = max + pad - lo
	const at = (value: number) => `${((value - lo) / span) * 100}%`

	return (
		<div className="flex flex-col gap-4">
			<div className="flex flex-wrap items-center gap-2">
				<Badge variant={meta.variant}>{meta.label}</Badge>
				<span className="text-xs text-muted-foreground">
					за {formatMonths(expectation.horizon_months)}, оценка модели
				</span>
			</div>

			<div
				role="img"
				aria-label={`Оценка портфеля от ${formatPercent(range.low, { signed: true })} до ${formatPercent(range.high, { signed: true })}, середина ${formatPercent(range.mid, { signed: true })}. Депозит ${formatPercent(deposit, { signed: true })}.`}
				className="relative h-14"
			>
				<div className="absolute inset-x-0 top-6 h-px bg-border" />
				{min < 0 && (
					<span
						aria-hidden
						className="absolute top-3 h-7 w-px bg-border-strong"
						style={{ left: at(0) }}
					/>
				)}
				<span
					aria-hidden
					className="absolute top-4 h-4 rounded-sm border border-estimate/60 bg-estimate/20"
					style={{
						left: at(range.low),
						width: `calc(${at(range.high)} - ${at(range.low)})`,
					}}
				/>
				<span
					aria-hidden
					className="absolute top-3 h-6 w-0.5 -translate-x-1/2 rounded-full bg-estimate"
					style={{ left: at(range.mid) }}
				/>
				<span
					aria-hidden
					className="absolute top-1 h-10 w-0.5 -translate-x-1/2 bg-deposit"
					style={{ left: at(deposit) }}
				/>
				<span
					aria-hidden
					className="absolute top-10 -translate-x-1/2 tabular text-[0.6875rem] whitespace-nowrap text-deposit"
					style={{ left: at(deposit) }}
				>
					депозит {formatPercent(deposit, { signed: true })}
				</span>
			</div>

			<dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
				<div>
					<dt className="text-xs text-muted-foreground">Портфель, оценка</dt>
					<dd className="tabular font-medium text-estimate">
						{formatPercent(range.low, { signed: true })} …{' '}
						{formatPercent(range.high, { signed: true })}
					</dd>
				</div>
				<div>
					<dt className="text-xs text-muted-foreground">Середина оценки</dt>
					<dd className="tabular font-medium text-estimate">
						≈ {formatPercent(range.mid, { signed: true })}
					</dd>
				</div>
				<div>
					<dt className="text-xs text-muted-foreground">
						<MetricHint term="deposit">Депозит</MetricHint>
					</dt>
					<dd className="tabular font-medium text-deposit">
						{formatPercent(deposit, { signed: true })}
					</dd>
				</div>
				<div>
					<dt className="text-xs text-muted-foreground">Разница, п. п.</dt>
					<dd className="tabular font-medium">
						{formatPoints(expectation.advantage_pp.low)} …{' '}
						{formatPoints(expectation.advantage_pp.high)}
					</dd>
				</div>
			</dl>
			<p className="text-sm text-muted-foreground">{meta.text}</p>
			<p className="text-xs text-subtle-foreground">
				Ставка {formatPercent(expectation.rate.rate_annual_pct)} годовых в
				тенге, капитализация ежемесячно. {expectation.rate.source}.
			</p>
		</div>
	)
}

export const formatPoints = (value: number) =>
	`${value > 0 ? '+' : value < 0 ? '−' : ''}${Math.abs(value).toLocaleString(
		'ru-RU',
		{
			minimumFractionDigits: 1,
			maximumFractionDigits: 1,
		},
	)}`
