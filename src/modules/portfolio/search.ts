import { z } from 'zod'

export const portfolioTabs = [
	'overview',
	'positions',
	'risk',
	'diversification',
	'history',
] as const

export const portfolioSearchSchema = z.object({
	tab: z.enum(portfolioTabs).optional().catch(undefined),
})

export type PortfolioTab = (typeof portfolioTabs)[number]
