type Numeric = number | string | null | undefined

const LOCALE = 'ru-RU'
const DASH = '—'

const cache = new Map<string, Intl.NumberFormat>()

function numberFormat(options: Intl.NumberFormatOptions) {
	const key = JSON.stringify(options)
	let format = cache.get(key)
	if (!format) {
		format = new Intl.NumberFormat(LOCALE, options)
		cache.set(key, format)
	}
	return format
}

export function toNumber(value: Numeric) {
	if (value === null || value === undefined || value === '') return null
	const parsed = typeof value === 'number' ? value : Number(value)
	return Number.isFinite(parsed) ? parsed : null
}

export type Trend = 'positive' | 'negative' | 'neutral'

export function trendOf(value: Numeric): Trend {
	const number = toNumber(value)
	if (number === null || Math.abs(number) < 0.005) return 'neutral'
	return number > 0 ? 'positive' : 'negative'
}

interface MoneyOptions {
	signed?: boolean
	compact?: boolean
	fractionDigits?: number
}

function formatCurrency(
	value: Numeric,
	currency: 'KZT' | 'USD',
	options: MoneyOptions = {},
) {
	const number = toNumber(value)
	if (number === null) return DASH
	const digits = options.fractionDigits ?? (currency === 'KZT' ? 0 : 2)
	return numberFormat({
		style: 'currency',
		currency,
		currencyDisplay: 'narrowSymbol',
		notation: options.compact ? 'compact' : 'standard',
		maximumFractionDigits: options.compact
			? (options.fractionDigits ?? 1)
			: digits,
		minimumFractionDigits: options.compact ? 0 : digits,
		signDisplay: options.signed ? 'exceptZero' : 'auto',
	}).format(number)
}

export const formatKzt = (value: Numeric, options?: MoneyOptions) =>
	formatCurrency(value, 'KZT', options)

export const formatUsd = (value: Numeric, options?: MoneyOptions) =>
	formatCurrency(value, 'USD', options)

export function formatPercent(
	value: Numeric,
	options: { signed?: boolean; fractionDigits?: number } = {},
) {
	const number = toNumber(value)
	if (number === null) return DASH
	const digits = options.fractionDigits ?? 1
	return numberFormat({
		style: 'percent',
		maximumFractionDigits: digits,
		minimumFractionDigits: digits,
		signDisplay: options.signed ? 'exceptZero' : 'auto',
	}).format(number / 100)
}

export const formatShare = (weight: Numeric, fractionDigits = 1) => {
	const number = toNumber(weight)
	return number === null
		? DASH
		: formatPercent(number * 100, { fractionDigits })
}

export const formatLoss = (value: Numeric) => {
	const number = toNumber(value)
	return number === null ? DASH : formatPercent(-Math.abs(number))
}

export function formatNumber(value: Numeric, fractionDigits = 2) {
	const number = toNumber(value)
	if (number === null) return DASH
	return numberFormat({ maximumFractionDigits: fractionDigits }).format(number)
}

export function formatRange(low: Numeric, high: Numeric) {
	return `${formatPercent(low, { signed: true })} … ${formatPercent(high, { signed: true })}`
}

const dateFormat = new Intl.DateTimeFormat(LOCALE, {
	day: 'numeric',
	month: 'short',
	year: 'numeric',
	timeZone: 'UTC',
})
const shortDateFormat = new Intl.DateTimeFormat(LOCALE, {
	day: 'numeric',
	month: 'short',
	timeZone: 'UTC',
})
const dateTimeFormat = new Intl.DateTimeFormat(LOCALE, {
	day: 'numeric',
	month: 'short',
	hour: '2-digit',
	minute: '2-digit',
})

const parseDate = (value: string) =>
	new Date(value.length === 10 ? `${value}T00:00:00Z` : value)

export const formatDate = (value: string | null | undefined) =>
	value ? dateFormat.format(parseDate(value)) : DASH

export const formatShortDate = (value: string | null | undefined) =>
	value ? shortDateFormat.format(parseDate(value)) : DASH

export const formatDateTime = (value: string | null | undefined) =>
	value ? dateTimeFormat.format(parseDate(value)) : DASH

export function formatMonths(months: number) {
	if (months % 12 === 0) {
		const years = months / 12
		return `${years} ${plural(years, ['год', 'года', 'лет'])}`
	}
	return `${months} ${plural(months, ['месяц', 'месяца', 'месяцев'])}`
}

export function plural(count: number, forms: [string, string, string]) {
	const mod10 = count % 10
	const mod100 = count % 100
	if (mod10 === 1 && mod100 !== 11) return forms[0]
	if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1]
	return forms[2]
}
