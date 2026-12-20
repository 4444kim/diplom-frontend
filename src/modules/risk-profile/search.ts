import { z } from 'zod'

/**
 * Предложение изменить один параметр, например после отказа анализа.
 * Форма только подставляет значение: сохраняет его пользователь сам.
 */
export const parametersEditSearchSchema = z.object({
	field: z
		.enum(['max_loss_pct', 'horizon_months', 'target_annual_pct'])
		.optional()
		.catch(undefined),
	value: z.coerce.number().min(0).max(120).optional().catch(undefined),
})

export type ParameterSuggestion = {
	field: NonNullable<z.infer<typeof parametersEditSearchSchema>['field']>
	value: number
}
