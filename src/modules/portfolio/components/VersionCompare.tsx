import { Link } from '@tanstack/react-router'
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import type {
	VersionResponse,
	VersionSummaryResponse,
} from '@/shared/api/contract'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import {
	formatDate,
	formatKzt,
	formatPercent,
	formatShare,
} from '@/shared/finance/format'
import { cn } from '@/shared/lib/cn'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/shared/components/ui/select'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { versionSourceLabels } from '../lib/labels'
import { useVersion } from '../queries/queries'

const EPS = 0.0005

interface MetricRow {
	label: string
	left: number | null
	right: number | null
	better: 'up' | 'down' | 'none'
	format: (value: number | null) => string
}

function metricRows(
	left: VersionResponse,
	right: VersionResponse,
): MetricRow[] {
	const pct = (value: number | null) => formatPercent(value)
	const top = (version: VersionResponse) =>
		version.positions.reduce((max, item) => Math.max(max, item.weight), 0) * 100
	return [
		{
			label: 'Ожидаемая доходность',
			left: left.metrics?.expected_return_pct?.mid ?? null,
			right: right.metrics?.expected_return_pct?.mid ?? null,
			better: 'up',
			format: (value) => formatPercent(value, { signed: true }),
		},
		{
			label: 'Оценочный риск',
			left: left.metrics?.cvar_95_pct ?? null,
			right: right.metrics?.cvar_95_pct ?? null,
			better: 'down',
			format: pct,
		},
		{
			label: 'Волатильность',
			left: left.metrics?.volatility_pct ?? null,
			right: right.metrics?.volatility_pct ?? null,
			better: 'down',
			format: pct,
		},
		{
			label: 'Крупнейшая позиция',
			left: top(left),
			right: top(right),
			better: 'down',
			format: pct,
		},
		{
			label: 'Количество активов',
			left: left.positions.length,
			right: right.positions.length,
			better: 'none',
			format: (value) => (value === null ? '—' : String(value)),
		},
	]
}

function tone(row: MetricRow) {
	if (row.left === null || row.right === null || row.better === 'none')
		return ''
	const delta = row.right - row.left
	if (Math.abs(delta) < 0.05) return 'text-muted-foreground'
	return (row.better === 'up' ? delta > 0 : delta < 0)
		? 'text-positive'
		: 'text-negative'
}

function VersionPick({
	label,
	value,
	versions,
	onChange,
}: {
	label: string
	value: string
	versions: VersionSummaryResponse[]
	onChange: (id: string) => void
}) {
	return (
		<label className="flex min-w-0 flex-1 flex-col gap-1.5">
			<span className="text-xs text-muted-foreground">{label}</span>
			<Select
				value={value}
				onValueChange={onChange}
			>
				<SelectTrigger
					className="w-full"
					aria-label={label}
				>
					<SelectValue />
				</SelectTrigger>
				<SelectContent>
					{versions.map((version) => (
						<SelectItem
							key={version.id}
							value={version.id}
						>
							Версия {version.version},{' '}
							{versionSourceLabels[version.source].toLowerCase()}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
		</label>
	)
}

/** Flow 13.3: что изменилось между двумя версиями в составе и в оценке модели. */
export function VersionCompare({
	portfolioId,
	versions,
	leftId,
	rightId,
	currentId,
	onChange,
}: {
	portfolioId: string
	versions: VersionSummaryResponse[]
	leftId: string
	rightId: string
	currentId: string
	onChange: (left: string, right: string) => void
}) {
	const left = useVersion(leftId)
	const right = useVersion(rightId)

	return (
		<section
			aria-labelledby="version-compare"
			className="flex flex-col gap-4 rounded-lg border bg-card p-4"
		>
			<h3
				id="version-compare"
				className="font-semibold"
			>
				Сравнение версий
			</h3>
			<div className="flex flex-col gap-3 sm:flex-row">
				<VersionPick
					label="Было"
					value={leftId}
					versions={versions}
					onChange={(id) => onChange(id, rightId)}
				/>
				<VersionPick
					label="Стало"
					value={rightId}
					versions={versions}
					onChange={(id) => onChange(leftId, id)}
				/>
			</div>

			{left.isError || right.isError ? (
				<ErrorState error={left.error ?? right.error} />
			) : !left.data || !right.data ? (
				<Skeleton className="h-48" />
			) : leftId === rightId ? (
				<p className="text-sm text-muted-foreground">
					Выберите две разные версии.
				</p>
			) : (
				<CompareBody
					portfolioId={portfolioId}
					left={left.data}
					right={right.data}
					currentId={currentId}
				/>
			)}
		</section>
	)
}

function CompareBody({
	portfolioId,
	left,
	right,
	currentId,
}: {
	portfolioId: string
	left: VersionResponse
	right: VersionResponse
	currentId: string
}) {
	const tickers = [
		...new Set([
			...right.positions.map((item) => item.ticker),
			...left.positions.map((item) => item.ticker),
		]),
	]
	const rows = tickers.map((ticker) => {
		const was =
			left.positions.find((item) => item.ticker === ticker)?.weight ?? 0
		const now =
			right.positions.find((item) => item.ticker === ticker)?.weight ?? 0
		return { ticker, was, now, delta: now - was }
	})
	const changed = rows.filter((row) => Math.abs(row.delta) > EPS)

	return (
		<div className="flex flex-col gap-5">
			<p className="text-sm text-muted-foreground">
				{formatDate(left.priced_on)}, {formatKzt(left.capital_kzt)} →{' '}
				{formatDate(right.priced_on)}, {formatKzt(right.capital_kzt)}.{' '}
				{changed.length
					? `Изменилось позиций: ${changed.length}.`
					: 'Состав одинаковый.'}
				{right.reason && ` Причина: «${right.reason}».`}
			</p>

			<table className="w-full text-sm">
				<caption className="sr-only">
					Оценка модели на дату каждой версии
				</caption>
				<thead className="text-xs text-muted-foreground">
					<tr className="border-b">
						<th
							scope="col"
							className="py-2 text-left font-normal"
						>
							Оценка на дату версии
						</th>
						<th
							scope="col"
							className="py-2 text-right font-normal"
						>
							v{left.version}
						</th>
						<th
							scope="col"
							className="py-2 text-right font-normal"
						>
							v{right.version}
						</th>
					</tr>
				</thead>
				<tbody className="divide-y">
					{metricRows(left, right).map((row) => (
						<tr key={row.label}>
							<th
								scope="row"
								className="py-2 text-left text-xs font-normal text-muted-foreground"
							>
								{row.label}
							</th>
							<td className="py-2 text-right tabular text-muted-foreground">
								{row.format(row.left)}
							</td>
							<td
								className={cn('py-2 text-right tabular font-medium', tone(row))}
							>
								{row.format(row.right)}
							</td>
						</tr>
					))}
				</tbody>
			</table>

			<div className="flex flex-col gap-2">
				<h4 className="text-sm font-medium">Доли активов</h4>
				<ul className="flex flex-col divide-y rounded-md border text-sm">
					{rows.map((row) => {
						const Icon =
							row.delta > EPS
								? ArrowUpRight
								: row.delta < -EPS
									? ArrowDownRight
									: Minus
						return (
							<li
								key={row.ticker}
								className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-3 px-3 py-2"
							>
								<span className="flex items-center gap-2 font-medium">
									{row.ticker}
									{row.was <= EPS && <Badge variant="info">новая</Badge>}
									{row.now <= EPS && (
										<Badge variant="negative">исключена</Badge>
									)}
								</span>
								<span className="tabular text-muted-foreground">
									{formatShare(row.was)}
								</span>
								<span className="tabular">{formatShare(row.now)}</span>
								<Icon
									aria-label={
										row.delta > EPS
											? 'больше'
											: row.delta < -EPS
												? 'меньше'
												: 'без изменений'
									}
									className={cn(
										'size-4',
										Math.abs(row.delta) > EPS
											? 'text-foreground'
											: 'text-subtle-foreground',
									)}
								/>
							</li>
						)
					})}
				</ul>
			</div>

			{left.id !== currentId && (
				<Button
					variant="outline"
					asChild
					className="self-start"
				>
					<Link
						to="/portfolios/$portfolioId/edit"
						params={{ portfolioId }}
						search={{ from: left.id }}
					>
						Восстановить состав версии {left.version}
					</Link>
				</Button>
			)}
		</div>
	)
}
