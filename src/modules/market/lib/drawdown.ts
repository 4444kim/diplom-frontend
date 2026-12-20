import type { ChartPoint } from '@/shared/charts/FinanceChart'

/** Отклонение каждой цены закрытия от предыдущего максимума, в процентах (≤ 0). */
export function drawdownSeries(points: ChartPoint[]): ChartPoint[] {
	let peak = -Infinity
	return points.map((point) => {
		peak = Math.max(peak, point.value)
		return {
			date: point.date,
			value: peak > 0 ? Math.round((point.value / peak - 1) * 10000) / 100 : 0,
		}
	})
}
