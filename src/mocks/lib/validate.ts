import type { z } from 'zod'
import { fail } from './http'

export function parseBody<T extends z.ZodType>(schema: T, body: unknown) {
	const result = schema.safeParse(body ?? {})
	if (result.success) return result.data as z.infer<T>
	const issue = result.error.issues[0]
	return fail(
		422,
		'VALIDATION_FAILED',
		issue?.message ?? 'Проверьте введённые данные',
		issue?.path.join('.'),
	)
}
