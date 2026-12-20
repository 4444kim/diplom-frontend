import { useCallback, useMemo, useState } from 'react'
import { formatDate, formatShortDate } from '@/shared/finance/format'
import { useMediaQuery } from '@/shared/hooks/useMediaQuery'
import { cn } from '@/shared/lib/cn'
import { EChart } from './EChart'
import { chartTokens } from './tokens'

export interface ChartPoint {
	date: string
	value: number
}

export interface Candle {
	date: string
	open: number
	high: number
	low: number
	close: number
}

/**
 * Происхождение ряда определяет его вид во всех графиках:
 * fact — наблюдаемые данные, сплошная линия;
 * estimate — оценка модели, пунктир фиолетового цвета;
 * deposit — депозитный ориентир, ступенчатая золотая линия;
 * compare — второстепенный ряд для сравнения, тонкая приглушённая линия.
 */
export type SeriesKind = 'fact' | 'estimate' | 'deposit' | 'compare'

export interface ChartSeries {
	id: string
	label: string
	kind: SeriesKind
	points: ChartPoint[]
	/** Интервал оценки: заливка между нижней и верхней границей. */
	band?: { date: string; low: number; high: number }[]
}

export interface ChartMarker {
	date: string
	label: string
}

interface FinanceChartProps {
	series: ChartSeries[]
	ariaLabel: string
	formatValue: (value: number) => string
	/** Короткий формат для оси; по умолчанию formatValue. */
	formatAxis?: (value: number) => string
	/** Свечи вместо линии первого ряда. */
	candles?: Candle[]
	markers?: ChartMarker[]
	/** Площадь под основным фактическим рядом. */
	area?: boolean
	className?: string
	/** Подпись над графиком слева, например «Цена закрытия». */
	caption?: string
	/** Подсказка о жестах под графиком. */
	showHint?: boolean
}

const kindLabel: Record<SeriesKind, string> = {
	fact: 'факт',
	estimate: 'оценка',
	deposit: 'депозит',
	compare: 'сравнение',
}

function seriesColor(kind: SeriesKind, tokens: ReturnType<typeof chartTokens>) {
	if (kind === 'estimate') return tokens.estimate
	if (kind === 'deposit') return tokens.deposit
	if (kind === 'compare') return tokens.muted
	return tokens.line
}

const NO_MARKERS: ChartMarker[] = []

/** Все даты всех рядов по возрастанию — общая ось X. */
function axisDates(series: ChartSeries[], candles?: Candle[]) {
	const dates = new Set<string>()
	for (const item of series)
		for (const point of item.points) dates.add(point.date)
	for (const item of series)
		for (const point of item.band ?? []) dates.add(point.date)
	for (const candle of candles ?? []) dates.add(candle.date)
	return [...dates].sort()
}

export function FinanceChart({
	series,
	ariaLabel,
	formatValue,
	formatAxis = formatValue,
	candles,
	markers = NO_MARKERS,
	area = true,
	className,
	caption,
	showHint = true,
}: FinanceChartProps) {
	const coarse = useMediaQuery('(pointer: coarse)')
	const [pointer, setPointer] = useState<number | null>(null)
	const dates = useMemo(() => axisDates(series, candles), [series, candles])
	const lookup = useMemo(
		() =>
			series.map(
				(item) =>
					new Map(item.points.map((point) => [point.date, point.value])),
			),
		[series],
	)
	const zoomable = dates.length > 45

	const option = useMemo(() => {
		const tokens = chartTokens()
		const lineSeries = series.map((item, index) => {
			const color = seriesColor(item.kind, tokens)
			const values = lookup[index] ?? new Map<string, number>()
			const primaryFact = index === 0 && item.kind === 'fact'
			return {
				id: item.id,
				name: item.label,
				type: 'line',
				data: dates.map((date) => values.get(date) ?? null),
				connectNulls: true,
				showSymbol: false,
				symbolSize: 6,
				step: item.kind === 'deposit' ? 'end' : undefined,
				smooth: item.kind === 'estimate' ? 0.3 : 0,
				z: item.kind === 'fact' ? 4 : 3,
				emphasis: { disabled: true },
				lineStyle: {
					color,
					width: item.kind === 'compare' ? 1.25 : 2,
					type: item.kind === 'estimate' ? [6, 4] : 'solid',
				},
				itemStyle: { color },
				areaStyle:
					primaryFact && area && !candles
						? {
								color: {
									type: 'linear',
									x: 0,
									y: 0,
									x2: 0,
									y2: 1,
									colorStops: [
										{ offset: 0, color: `${tokens.line}40` },
										{ offset: 1, color: `${tokens.line}00` },
									],
								},
							}
						: undefined,
				markLine:
					index === 0 && markers.length
						? {
								symbol: 'none',
								silent: true,
								label: {
									show: true,
									position: 'insideEndTop',
									color: tokens.muted,
									fontSize: 10,
									formatter: (params: { name: string }) => params.name,
								},
								lineStyle: { color: tokens.crosshair, type: 'dotted' },
								data: markers.map((marker) => ({
									xAxis: marker.date,
									name: marker.label,
								})),
							}
						: undefined,
			}
		})

		const bands = series.flatMap((item) => {
			if (!item.band?.length) return []
			const low = new Map(item.band.map((point) => [point.date, point.low]))
			const high = new Map(item.band.map((point) => [point.date, point.high]))
			const stack = `band-${item.id}`
			const color = seriesColor(item.kind, tokens)
			return [
				{
					id: `${item.id}-low`,
					type: 'line',
					stack,
					silent: true,
					showSymbol: false,
					lineStyle: { opacity: 0 },
					data: dates.map((date) => low.get(date) ?? null),
				},
				{
					id: `${item.id}-band`,
					type: 'line',
					stack,
					silent: true,
					showSymbol: false,
					lineStyle: { opacity: 0 },
					areaStyle: { color: `${color}26` },
					data: dates.map((date) => {
						const top = high.get(date)
						const bottom = low.get(date)
						return top === undefined || bottom === undefined
							? null
							: top - bottom
					}),
				},
			]
		})

		const candleMap = new Map(
			(candles ?? []).map((candle) => [candle.date, candle]),
		)
		const candleSeries = candles
			? [
					{
						id: 'candles',
						type: 'candlestick',
						barMaxWidth: 10,
						data: dates.map((date) => {
							const candle = candleMap.get(date)
							return candle
								? [candle.open, candle.close, candle.low, candle.high]
								: '-'
						}),
						itemStyle: {
							color: tokens.up,
							color0: tokens.down,
							borderColor: tokens.up,
							borderColor0: tokens.down,
						},
					},
				]
			: []

		return {
			animationDuration: 280,
			animationDurationUpdate: 280,
			grid: {
				left: 4,
				right: 8,
				top: 8,
				bottom: zoomable ? 40 : 4,
				outerBoundsMode: 'same',
				outerBoundsContain: 'axisLabel',
			},
			tooltip: {
				trigger: 'axis',
				showContent: false,
				triggerOn: coarse ? 'click' : 'mousemove',
				axisPointer: {
					type: 'cross',
					snap: true,
					lineStyle: { color: tokens.crosshair, type: 'dashed', width: 1 },
					crossStyle: { color: tokens.crosshair, type: 'dashed', width: 1 },
					label: {
						backgroundColor: tokens.raised,
						borderColor: tokens.border,
						borderWidth: 1,
						color: tokens.text,
						fontSize: 11,
						fontFamily: 'inherit',
					},
				},
			},
			dataZoom: zoomable
				? [
						{
							type: 'inside',
							disabled: coarse,
							zoomOnMouseWheel: 'shift',
							moveOnMouseWheel: false,
							moveOnMouseMove: true,
							minValueSpan: 10,
						},
						{
							type: 'slider',
							height: 22,
							bottom: 6,
							borderColor: tokens.border,
							backgroundColor: 'transparent',
							fillerColor: `${tokens.line}1f`,
							dataBackground: {
								lineStyle: { color: tokens.muted, opacity: 0.6 },
								areaStyle: { color: tokens.muted, opacity: 0.12 },
							},
							selectedDataBackground: {
								lineStyle: { color: tokens.line },
								areaStyle: { color: tokens.line, opacity: 0.18 },
							},
							handleStyle: {
								color: tokens.raised,
								borderColor: tokens.line,
							},
							moveHandleSize: 6,
							moveHandleStyle: { color: tokens.border },
							textStyle: { color: tokens.muted, fontSize: 10 },
							labelFormatter: (index: number) =>
								formatShortDate(dates[index] ?? ''),
							brushSelect: false,
							minValueSpan: 10,
						},
					]
				: undefined,
			xAxis: {
				type: 'category',
				data: dates,
				boundaryGap: Boolean(candles),
				axisLine: { lineStyle: { color: tokens.grid } },
				axisTick: { show: false },
				axisLabel: {
					color: tokens.muted,
					fontSize: 11,
					hideOverlap: true,
					formatter: (value: string) => formatShortDate(value),
				},
				axisPointer: {
					label: {
						formatter: (params: { value: string }) => formatDate(params.value),
					},
				},
			},
			yAxis: {
				type: 'value',
				scale: true,
				position: 'right',
				splitNumber: 4,
				splitLine: { lineStyle: { color: tokens.grid } },
				axisLabel: {
					color: tokens.muted,
					fontSize: 11,
					formatter: (value: number) => formatAxis(value),
				},
				axisPointer: {
					label: {
						formatter: (params: { value: number }) => formatAxis(params.value),
					},
				},
			},
			series: [...bands, ...candleSeries, ...lineSeries],
		}
	}, [
		series,
		lookup,
		dates,
		candles,
		markers,
		area,
		zoomable,
		coarse,
		formatAxis,
	])

	const handlePointer = useCallback(
		(index: number | null) => setPointer(index),
		[],
	)
	const activeIndex = pointer ?? dates.length - 1
	const activeDate = dates[activeIndex]
	const activeCandle = candles?.find((candle) => candle.date === activeDate)

	return (
		<figure className="flex flex-col gap-2">
			<figcaption
				aria-live="off"
				className="flex min-h-10 flex-wrap items-baseline gap-x-4 gap-y-1 text-xs"
			>
				<span className="tabular text-muted-foreground">
					{caption ? `${caption}, ` : ''}
					{activeDate ? formatDate(activeDate) : '—'}
				</span>
				{activeCandle && (
					<span className="flex gap-2 tabular text-muted-foreground">
						<span>
							Откр{' '}
							<b className="font-medium text-foreground">
								{formatValue(activeCandle.open)}
							</b>
						</span>
						<span>
							Макс{' '}
							<b className="font-medium text-foreground">
								{formatValue(activeCandle.high)}
							</b>
						</span>
						<span>
							Мин{' '}
							<b className="font-medium text-foreground">
								{formatValue(activeCandle.low)}
							</b>
						</span>
						<span>
							Закр{' '}
							<b className="font-medium text-foreground">
								{formatValue(activeCandle.close)}
							</b>
						</span>
					</span>
				)}
				{series.map((item, index) => {
					const value = activeDate ? lookup[index]?.get(activeDate) : undefined
					return (
						<span
							key={item.id}
							className="inline-flex items-center gap-1.5"
						>
							<KindGlyph kind={item.kind} />
							<span className="text-muted-foreground">
								{item.label}
								{item.kind !== 'fact' && item.kind !== 'compare' && (
									<span className="sr-only"> ({kindLabel[item.kind]})</span>
								)}
							</span>
							<b className="tabular font-medium text-foreground">
								{value === undefined ? '—' : formatValue(value)}
							</b>
						</span>
					)
				})}
			</figcaption>
			<EChart
				option={option}
				ariaLabel={ariaLabel}
				onPointer={handlePointer}
				className={cn(zoomable && 'h-64 sm:h-72', className)}
			/>
			{zoomable && showHint && (
				<p className="text-[0.6875rem] text-subtle-foreground">
					{coarse
						? 'Нажмите на график, чтобы увидеть значение. Ползунок снизу меняет видимый участок.'
						: 'Наведите курсор, чтобы увидеть значение. Перетаскивание сдвигает график, Shift + колесо меняет масштаб.'}
				</p>
			)}
		</figure>
	)
}

/** Мини-образец линии: сплошная, пунктир или ступенька — чтобы смысл не держался только на цвете. */
export function KindGlyph({ kind }: { kind: SeriesKind }) {
	const stroke =
		kind === 'estimate'
			? 'var(--estimate)'
			: kind === 'deposit'
				? 'var(--deposit)'
				: kind === 'compare'
					? 'var(--muted-foreground)'
					: 'var(--chart-fact)'
	const path = kind === 'deposit' ? 'M1 9 H8 V4 H17' : 'M1 6.5 H17'
	return (
		<svg
			aria-hidden
			width="18"
			height="12"
			viewBox="0 0 18 12"
			className="shrink-0"
		>
			<path
				d={path}
				fill="none"
				stroke={stroke}
				strokeWidth="2"
				strokeDasharray={kind === 'estimate' ? '4 3' : undefined}
				strokeLinecap="round"
			/>
		</svg>
	)
}
