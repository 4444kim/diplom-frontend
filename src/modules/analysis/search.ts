import { z } from 'zod'

export const analysisSetupSearchSchema = z.object({
	include: z.string().optional().catch(undefined),
	portfolio: z.string().optional().catch(undefined),
})

export type AnalysisSetupSearch = z.infer<typeof analysisSetupSearchSchema>
