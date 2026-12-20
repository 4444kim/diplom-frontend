import { z } from 'zod'

export const marketSearchSchema = z.object({
	q: z.string().optional().catch(undefined),
	tab: z.enum(['watchlist']).optional().catch(undefined),
	type: z.enum(['STOCK', 'ETF']).optional().catch(undefined),
	sector: z.string().optional().catch(undefined),
	sort: z.enum(['change', 'price']).optional().catch(undefined),
})

export type MarketSearch = z.infer<typeof marketSearchSchema>
