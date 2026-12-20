export type ValuationPeriod = '1M' | '3M' | '6M' | '1Y' | 'ALL'
export type AttributionPeriod = '1D' | '1W' | '1M' | '3M' | 'ALL'
export type PortfolioStatusFilter = 'ACTIVE' | 'ARCHIVED'

export const valuationPeriods: { value: ValuationPeriod; label: string }[] = [
	{ value: '1M', label: '1М' },
	{ value: '3M', label: '3М' },
	{ value: '6M', label: '6М' },
	{ value: '1Y', label: '1Г' },
	{ value: 'ALL', label: 'Всё' },
]

export const attributionPeriods: { value: AttributionPeriod; label: string }[] =
	[
		{ value: '1D', label: 'День' },
		{ value: '1W', label: 'Неделя' },
		{ value: '1M', label: 'Месяц' },
		{ value: '3M', label: '3 мес.' },
		{ value: 'ALL', label: 'Всё' },
	]
