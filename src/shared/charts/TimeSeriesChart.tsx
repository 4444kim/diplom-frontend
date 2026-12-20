import { useMemo } from 'react'
import {
	FinanceChart,
	type ChartMarker,
	type ChartPoint,
	type SeriesKind,
} from './FinanceChart'

export type { ChartPoint } from './FinanceChart'

interface TimeSeriesChartProps {
	points: ChartPoint[]
	formatValue: (value: number) => string
	ariaLabel: string
	markers?: ChartMarker[]
	className?: string
	label?: string
	kind?: SeriesKind
}

/** Один ряд — частный случай FinanceChart. */
export function TimeSeriesChart({
	points,
	formatValue,
	ariaLabel,
	markers,
	className,
	label = 'Значение',
	kind = 'fact',
}: TimeSeriesChartProps) {
	const series = useMemo(
		() => [{ id: 'main', label, kind, points }],
		[label, kind, points],
	)
	return (
		<FinanceChart
			series={series}
			formatValue={formatValue}
			ariaLabel={ariaLabel}
			markers={markers}
			className={className}
		/>
	)
}
