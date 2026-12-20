import { db } from '../db/store'
import type { Context } from './router'

export function idempotent<T>(
	context: Context,
	scope: string,
	compute: () => T,
): T {
	if (!context.idempotencyKey) return compute()
	const key = `${context.user.id}:${scope}:${context.idempotencyKey}`
	if (key in db.idempotency) return db.idempotency[key] as T
	const value = compute()
	db.idempotency[key] = value
	return value
}
