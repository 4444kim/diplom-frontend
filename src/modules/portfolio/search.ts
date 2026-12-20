import { z } from 'zod'

export const portfolioTabs = [
	'overview',
	'positions',
	'risk',
	'diversification',
	'result',
	'history',
] as const

export const portfolioSearchSchema = z.object({
	tab: z.enum(portfolioTabs).optional().catch(undefined),
})

export type PortfolioTab = (typeof portfolioTabs)[number]

/** Редактор состава: `add` открывает добавление выбранного актива (Flow 3.4). */
export const scenarioSearchSchema = z.object({
	add: z
		.string()
		.trim()
		.toUpperCase()
		.regex(/^[A-Z0-9.-]{1,12}$/)
		.optional()
		.catch(undefined),
	/** Восстановить состав прежней версии (Flow 13.4). */
	from: z.uuid().optional().catch(undefined),
})
