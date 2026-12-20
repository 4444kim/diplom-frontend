import { z } from 'zod'

export const marketSearchSchema = z.object({
	q: z.string().optional().catch(undefined),
	tab: z.enum(['watchlist']).optional().catch(undefined),
	type: z.enum(['STOCK', 'ETF']).optional().catch(undefined),
	sector: z.string().optional().catch(undefined),
	risk: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional().catch(undefined),
	sort: z
		.enum(['change', 'price', 'return_1y', 'volatility'])
		.optional()
		.catch(undefined),
	order: z.enum(['asc', 'desc']).optional().catch(undefined),
})

export type MarketSearch = z.infer<typeof marketSearchSchema>

export const instrumentTabs = ['price', 'risk', 'model', 'metrics'] as const
export type InstrumentTab = (typeof instrumentTabs)[number]

export const instrumentSearchSchema = z.object({
	tab: z.enum(instrumentTabs).optional().catch(undefined),
	period: z.enum(['1M', '3M', '1Y', '3Y', 'ALL']).optional().catch(undefined),
	chart: z.enum(['line', 'candles']).optional().catch(undefined),
})

export type InstrumentSearch = z.infer<typeof instrumentSearchSchema>
