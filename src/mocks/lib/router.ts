import type { UserRecord } from '../db/types'
import type { MockResult } from './http'

export type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export interface Context {
	params: Record<string, string>
	query: URLSearchParams
	body: unknown
	idempotencyKey: string | null
	user: UserRecord
}

export interface Route {
	method: Method
	pattern: string
	public?: boolean
	handle: (context: Context) => MockResult
}

export const route = (
	method: Method,
	pattern: string,
	handle: Route['handle'],
	options: { public?: boolean } = {},
): Route => ({ method, pattern, handle, ...options })

export function matchRoute(routes: Route[], method: string, path: string) {
	const parts = path.split('/').filter(Boolean)
	for (const candidate of routes) {
		if (candidate.method !== method) continue
		const pattern = candidate.pattern.split('/').filter(Boolean)
		if (pattern.length !== parts.length) continue
		const params: Record<string, string> = {}
		const matched = pattern.every((segment, index) => {
			const part = parts[index] ?? ''
			if (segment.startsWith(':')) {
				params[segment.slice(1)] = decodeURIComponent(part)
				return true
			}
			return segment === part
		})
		if (matched) return { route: candidate, params }
	}
	return null
}
