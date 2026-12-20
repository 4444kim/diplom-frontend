import { useMemo } from 'react'
import { formatDate, formatShortDate } from '@/shared/finance/format'
import { EChart } from './EChart'
import { chartTokens } from './tokens'

export interface ChartPoint {
	date: string
	value: number
}

interface TimeSeriesChartProps {
	points: ChartPoint[]
	formatValue: (value: number) => string
	ariaLabel: string
	markers?: { date: string; label: string }[]
	className?: string
}

export function TimeSeriesChart({
	points,
	formatValue,
	ariaLabel,
	markers = [],
	className,
}: TimeSeriesChartProps) {
	const option = useMemo(() => {
		const tokens = chartTokens()
		return {
			animationDuration: 300,
			grid: { left: 4, right: 4, top: 12, bottom: 4, containLabel: true },
			tooltip: {
				trigger: 'axis',
				backgroundColor: tokens.surface,
				borderColor: tokens.border,
				textStyle: { color: tokens.text, fontFamily: 'inherit', fontSize: 12 },
				axisPointer: {
					type: 'line',
					lineStyle: { color: tokens.muted, type: 'dashed' },
				},
				formatter: (params: { data: [string, number] }[]) => {
					const [date, value] = params[0]?.data ?? ['', 0]
					return `${formatDate(date)}<br/><b>${formatValue(value)}</b>`
				},
			},
			xAxis: {
				type: 'category',
				boundaryGap: false,
				axisLine: { lineStyle: { color: tokens.grid } },
				axisTick: { show: false },
				axisLabel: {
					color: tokens.muted,
					fontSize: 11,
					hideOverlap: true,
					formatter: (value: string) => formatShortDate(value),
				},
			},
			yAxis: {
				type: 'value',
				scale: true,
				splitNumber: 4,
				splitLine: { lineStyle: { color: tokens.grid } },
				axisLabel: {
					color: tokens.muted,
					fontSize: 11,
					formatter: (value: number) => formatValue(value),
				},
			},
			series: [
				{
					type: 'line',
					data: points.map((point) => [point.date, point.value]),
					showSymbol: false,
					smooth: 0.2,
					lineStyle: { color: tokens.line, width: 2 },
					itemStyle: { color: tokens.line },
					areaStyle: {
						color: {
							type: 'linear',
							x: 0,
							y: 0,
							x2: 0,
							y2: 1,
							colorStops: [
								{ offset: 0, color: `${tokens.area}66` },
								{ offset: 1, color: `${tokens.area}00` },
							],
						},
					},
					markLine: markers.length
						? {
								symbol: 'none',
								silent: true,
								label: { show: false },
								lineStyle: { color: tokens.marker, type: 'dashed' },
								data: markers.map((marker) => ({
									xAxis: marker.date,
									name: marker.label,
								})),
							}
						: undefined,
				},
			],
		}
	}, [points, formatValue, markers])

	return (
		<EChart
			option={option}
			ariaLabel={ariaLabel}
			className={className}
		/>
	)
}
