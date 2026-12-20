import { Link } from '@tanstack/react-router'
import {
	CircleOff,
	DatabaseZap,
	Landmark,
	OctagonX,
	ShieldAlert,
	TriangleAlert,
} from 'lucide-react'
import type {
	RunDiagnosisResponse,
	RunOptionResponse,
	RunResponse,
} from '@/shared/api/contract'
import { DataStamp } from '@/shared/finance/DataStamp'
import { formatMonths, formatPercent } from '@/shared/finance/format'
import { cn } from '@/shared/lib/cn'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from '@/shared/components/ui/card'
import { reasonOf } from '../lib/reasons'
import { RunParams } from './elements/RunParams'

const icons = {
	INFEASIBLE: CircleOff,
	INSUFFICIENT_DATA: DatabaseZap,
	FAILED: OctagonX,
	CANCELLED: TriangleAlert,
} as const

const titles = {
	INFEASIBLE: 'При ваших ограничениях подходящего портфеля нет',
	INSUFFICIENT_DATA: 'Недостаточно данных для достоверной оценки',
	FAILED: 'Расчёт не завершён',
	CANCELLED: 'Расчёт отменён',
} as const

const leads = {
	INFEASIBLE:
		'Это полноценный результат анализа, а не ошибка. Модель не предлагает портфель, который нарушит ваши ограничения, и не повышает риск сама.',
	INSUFFICIENT_DATA:
		'Без надёжной истории цен модель не даёт оценку: результат выглядел бы точным, но не был бы таким.',
	FAILED: 'Во время расчёта произошёл сбой. Параметры сохранены.',
	CANCELLED:
		'Вы остановили расчёт. Параметры сохранены, его можно запустить снова.',
} as const

type RejectedStatus = keyof typeof icons

export const isRejected = (
	status: RunResponse['status'],
): status is RejectedStatus => status in icons

/** Шкала «ваш лимит против достижимого»: насколько не хватило. */
function GapScale({
	label,
	limitLabel,
	limit,
	achievedLabel,
	achieved,
	better,
}: {
	label: string
	limitLabel: string
	limit: number
	achievedLabel: string
	achieved: number
	/** Для потери лучше меньше, для доходности — больше. */
	better: 'lower' | 'higher'
}) {
	const max = Math.max(limit, achieved) * 1.25 || 1
	const left = (Math.min(limit, achieved) / max) * 100
	const width = (Math.abs(achieved - limit) / max) * 100
	const gap = Math.abs(achieved - limit)
	return (
		<figure className="flex flex-col gap-3">
			<figcaption className="text-sm font-medium">{label}</figcaption>
			<div className="relative h-14">
				<div className="absolute inset-x-0 top-6 h-2 rounded-full bg-muted" />
				<div
					className="absolute top-6 h-2 rounded-full bg-negative/50"
					style={{ left: `${left}%`, width: `${width}%` }}
				/>
				<Marker
					position={(limit / max) * 100}
					tone="bg-primary"
					text={`${limitLabel} ${formatPercent(limit)}`}
					top
				/>
				<Marker
					position={(achieved / max) * 100}
					tone="bg-negative"
					text={`${achievedLabel} ${formatPercent(achieved)}`}
				/>
			</div>
			<p className="text-sm text-muted-foreground">
				Разрыв {gap.toLocaleString('ru-RU', { maximumFractionDigits: 1 })} п.
				п.:{' '}
				{better === 'lower'
					? 'даже самый осторожный набор рискует больше, чем вы допускаете.'
					: 'в рамках вашего лимита потерь больше получить нельзя.'}
			</p>
		</figure>
	)
}

function Marker({
	position,
	tone,
	text,
	top,
}: {
	position: number
	tone: string
	text: string
	top?: boolean
}) {
	return (
		<span
			className="absolute flex -translate-x-1/2 flex-col items-center"
			style={{
				left: `${Math.min(Math.max(position, 8), 92)}%`,
				top: top ? 0 : 22,
			}}
		>
			{top && <span className="tabular text-xs whitespace-nowrap">{text}</span>}
			<span className={cn('h-4 w-0.5 rounded-full', tone)} />
			{!top && (
				<span className="tabular text-xs whitespace-nowrap text-negative">
					{text}
				</span>
			)}
		</span>
	)
}

function optionLink(option: RunOptionResponse, run: RunResponse) {
	if (option.kind === 'DROP_TICKERS') {
		const remaining = run.params.include_tickers.filter(
			(ticker) => !run.missing_tickers.includes(ticker),
		)
		return (
			<Link
				to="/analysis"
				search={remaining.length ? { include: remaining.join(',') } : {}}
			>
				Повторить без этих тикеров
			</Link>
		)
	}
	if (option.kind === 'KEEP_DEPOSIT')
		return <Link to="/profile/methodology">Как считается депозит</Link>
	if (
		option.field_path === 'max_loss_pct' ||
		option.field_path === 'horizon_months' ||
		option.field_path === 'target_annual_pct'
	)
		return (
			<Link
				to="/profile/parameters/edit"
				search={{
					field: option.field_path,
					value: option.suggested_value ?? undefined,
				}}
			>
				Открыть параметры с этим значением
			</Link>
		)
	return <Link to="/profile/parameters/edit">Изменить параметры</Link>
}

function Options({
	diagnosis,
	run,
}: {
	diagnosis: RunDiagnosisResponse
	run: RunResponse
}) {
	return (
		<section
			aria-labelledby="run-options"
			className="flex flex-col gap-3"
		>
			<div className="flex flex-col gap-1">
				<h2
					id="run-options"
					className="text-lg font-semibold"
				>
					Что можно сделать
				</h2>
				<p className="text-sm text-muted-foreground">
					Ни один вариант не применяется автоматически. Выберите сами или ничего
					не меняйте.
				</p>
			</div>
			<ul className="grid gap-3 md:grid-cols-2">
				{diagnosis.options.map((option) => (
					<li
						key={option.kind}
						className={cn(
							'flex flex-col gap-3 rounded-lg border bg-card p-4',
							option.raises_risk && 'border-warning/40',
							option.kind === 'KEEP_DEPOSIT' && 'border-deposit/40',
						)}
					>
						<div className="flex flex-wrap items-center gap-2">
							{option.kind === 'KEEP_DEPOSIT' ? (
								<Landmark className="size-4 text-deposit" />
							) : option.raises_risk ? (
								<ShieldAlert className="size-4 text-warning" />
							) : null}
							<h3 className="font-medium">{option.title}</h3>
							{option.raises_risk && (
								<Badge variant="warning">больший риск</Badge>
							)}
						</div>
						<p className="text-sm text-muted-foreground">{option.text}</p>
						{option.kind === 'KEEP_DEPOSIT' && (
							<p className="tabular text-sm">
								Депозит за {formatMonths(diagnosis.horizon_months)}:{' '}
								<span className="font-semibold text-deposit">
									{formatPercent(diagnosis.deposit_return_pct, {
										signed: true,
									})}
								</span>
							</p>
						)}
						<Button
							asChild
							variant={option.raises_risk ? 'outline' : 'secondary'}
							size="sm"
							className="mt-auto self-start"
						>
							{optionLink(option, run)}
						</Button>
					</li>
				))}
			</ul>
		</section>
	)
}

export function RunRejected({
	run,
	status,
}: {
	run: RunResponse
	status: RejectedStatus
}) {
	const Icon = icons[status]
	const reason = status === 'CANCELLED' ? null : reasonOf(run.reason_code)
	const diagnosis = run.diagnosis
	const remaining = run.params.include_tickers.filter(
		(ticker) => !run.missing_tickers.includes(ticker),
	)

	return (
		<div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
			<div className="flex min-w-0 flex-col gap-6">
				<section
					className={cn(
						'flex flex-col gap-4 rounded-lg border bg-card p-5 sm:p-6',
						status === 'INFEASIBLE' || status === 'INSUFFICIENT_DATA'
							? 'border-warning/40'
							: 'border-border',
					)}
				>
					<div className="flex items-center gap-2 text-sm text-warning">
						<Icon className="size-4" />
						{status === 'INFEASIBLE'
							? 'Рекомендации нет'
							: status === 'INSUFFICIENT_DATA'
								? 'Оценка невозможна'
								: 'Нет результата'}
					</div>
					<h2 className="text-title">{titles[status]}</h2>
					<p className="max-w-prose text-muted-foreground">{leads[status]}</p>
					{reason && (
						<div className="flex flex-col gap-1 border-t pt-4 text-sm">
							<p className="font-medium">{reason.title}</p>
							<p className="text-muted-foreground">{reason.description}</p>
						</div>
					)}
					{run.missing_tickers.length > 0 && (
						<div className="flex flex-wrap items-center gap-2 text-sm">
							<span className="text-muted-foreground">
								Меньше года истории:
							</span>
							{run.missing_tickers.map((ticker) => (
								<Badge
									key={ticker}
									variant="warning"
								>
									{ticker}
								</Badge>
							))}
						</div>
					)}
					{diagnosis?.min_achievable_loss_pct != null && (
						<GapScale
							label="Допустимая потеря против минимально достижимой"
							limitLabel="ваш лимит"
							limit={diagnosis.max_loss_pct}
							achievedLabel="минимум"
							achieved={diagnosis.min_achievable_loss_pct}
							better="lower"
						/>
					)}
					{diagnosis?.target_annual_pct != null &&
						diagnosis.max_achievable_annual_pct != null && (
							<GapScale
								label="Ориентир доходности против достижимой"
								limitLabel="достижимо"
								limit={diagnosis.max_achievable_annual_pct}
								achievedLabel="ваш ориентир"
								achieved={diagnosis.target_annual_pct}
								better="higher"
							/>
						)}
				</section>

				{diagnosis && diagnosis.options.length > 0 ? (
					<Options
						diagnosis={diagnosis}
						run={run}
					/>
				) : (
					<div className="flex flex-col gap-3 sm:flex-row">
						<Button
							asChild
							size="lg"
						>
							<Link
								to="/analysis"
								search={
									remaining.length ? { include: remaining.join(',') } : {}
								}
							>
								Повторить анализ
							</Link>
						</Button>
						{reason && (
							<p className="self-center text-sm text-muted-foreground">
								{reason.fix}
							</p>
						)}
					</div>
				)}

				<div className="flex flex-wrap gap-3">
					<Button
						asChild
						variant="ghost"
					>
						<Link to="/analysis/history">История анализов</Link>
					</Button>
				</div>
				<DataStamp
					asOf={run.as_of}
					label="Дата расчёта"
					isTest={run.is_test}
				/>
			</div>
			<Card>
				<CardHeader>
					<CardTitle>Параметры расчёта</CardTitle>
				</CardHeader>
				<CardContent>
					<RunParams params={run.params} />
				</CardContent>
			</Card>
		</div>
	)
}
