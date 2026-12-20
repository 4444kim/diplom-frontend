const DAY = 86_400_000

export const toIsoDate = (date: Date) => date.toISOString().slice(0, 10)

export const parseDate = (iso: string) => new Date(`${iso}T00:00:00Z`)

export const isWeekend = (date: Date) =>
	date.getUTCDay() === 0 || date.getUTCDay() === 6

export function lastBusinessDay(from = new Date()) {
	const date = new Date(
		Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()),
	)
	while (isWeekend(date)) date.setTime(date.getTime() - DAY)
	return date
}

export const today = () => toIsoDate(lastBusinessDay())

export function addDays(iso: string, days: number) {
	return toIsoDate(new Date(parseDate(iso).getTime() + days * DAY))
}

export function addMonths(iso: string, months: number) {
	const date = parseDate(iso)
	date.setUTCMonth(date.getUTCMonth() + months)
	return toIsoDate(date)
}

export function businessDaysAgo(count: number, from = today()) {
	const date = parseDate(from)
	let left = count
	while (left > 0) {
		date.setTime(date.getTime() - DAY)
		if (!isWeekend(date)) left -= 1
	}
	return toIsoDate(date)
}

export const daysBetween = (from: string, to: string) =>
	Math.round((parseDate(to).getTime() - parseDate(from).getTime()) / DAY)

export const timestamp = (iso: string, hours = 10) =>
	new Date(parseDate(iso).getTime() + hours * 3_600_000).toISOString()

export const nowIso = () => new Date().toISOString()
