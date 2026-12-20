import type { Candle, ChartPoint } from './FinanceChart'

/** Понедельник недели, к которой относится дата (ISO, UTC). */
function weekStart(date: string) {
	const day = new Date(`${date}T00:00:00Z`)
	const shift = (day.getUTCDay() + 6) % 7
	day.setUTCDate(day.getUTCDate() - shift)
	return day.toISOString().slice(0, 10)
}

/**
 * Недельные свечи из дневных цен закрытия: открытие — первое закрытие недели,
 * закрытие — последнее, максимум и минимум — крайние закрытия.
 * Внутридневных цен в данных нет, поэтому свечи строятся только так и подписываются.
 */
export function weeklyCandles(points: ChartPoint[]): Candle[] {
	const weeks = new Map<string, ChartPoint[]>()
	for (const point of points) {
		const key = weekStart(point.date)
		const bucket = weeks.get(key)
		if (bucket) bucket.push(point)
		else weeks.set(key, [point])
	}
	return [...weeks.values()].map((bucket) => {
		const values = bucket.map((point) => point.value)
		const first = bucket[0] as ChartPoint
		const last = bucket[bucket.length - 1] as ChartPoint
		return {
			date: last.date,
			open: first.value,
			close: last.value,
			high: Math.max(...values),
			low: Math.min(...values),
		}
	})
}
