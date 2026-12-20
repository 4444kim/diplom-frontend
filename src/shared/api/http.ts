import type { Envelope, Page, SessionResponse } from './contract'
import { ApiError } from './errors'
import { applySession, clearSession, getAccessToken } from './session'

type QueryValue = string | number | boolean | null | undefined
type Query = Record<string, QueryValue>

interface RequestOptions {
	method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
	query?: Query
	body?: unknown
	signal?: AbortSignal
	idempotencyKey?: string
}

const API_BASE = '/api/v1'
const transport: typeof fetch = (input, init) =>
	import('@/mocks').then(({ mockFetch }) => mockFetch(input, init))
const anonymousPaths = ['/auth/login', '/auth/register', '/auth/refresh']

let refreshing: Promise<boolean> | null = null

function buildUrl(path: string, query?: Query) {
	const url = new URL(`${API_BASE}${path}`, window.location.origin)
	for (const [key, value] of Object.entries(query ?? {})) {
		if (value !== undefined && value !== null && value !== '')
			url.searchParams.set(key, String(value))
	}
	return url
}

async function send(path: string, options: RequestOptions) {
	const headers = new Headers({ Accept: 'application/json' })
	const token = getAccessToken()
	if (token) headers.set('Authorization', `Bearer ${token}`)
	if (options.idempotencyKey)
		headers.set('Idempotency-Key', options.idempotencyKey)
	if (options.body !== undefined)
		headers.set('Content-Type', 'application/json')

	try {
		return await transport(buildUrl(path, options.query), {
			method: options.method ?? 'GET',
			headers,
			body:
				options.body === undefined ? undefined : JSON.stringify(options.body),
			signal: options.signal,
			credentials: 'include',
		})
	} catch (error) {
		if (options.signal?.aborted) throw error
		throw new ApiError(0)
	}
}

export async function refreshSession() {
	refreshing ??= send('/auth/refresh', { method: 'POST' })
		.then(async (response) => {
			if (!response.ok) {
				clearSession()
				return false
			}
			const body = (await response.json()) as Envelope<SessionResponse>
			applySession(body.data)
			return true
		})
		.catch(() => {
			clearSession()
			return false
		})
		.finally(() => {
			refreshing = null
		})
	return refreshing
}

async function request(path: string, options: RequestOptions = {}) {
	let response = await send(path, options)
	if (response.status === 401 && !anonymousPaths.includes(path)) {
		if (await refreshSession()) response = await send(path, options)
	}
	if (!response.ok) {
		const body = await response.json().catch(() => undefined)
		throw new ApiError(response.status, body)
	}
	return response
}

async function json<T>(path: string, options?: RequestOptions) {
	const response = await request(path, options)
	if (response.status === 204) return undefined as T
	return (await response.json()) as T
}

export const http = {
	data: async <T>(path: string, options?: RequestOptions) =>
		(await json<Envelope<T>>(path, options)).data,
	page: <T>(path: string, options?: RequestOptions) =>
		json<Page<T>>(path, options),
	void: async (path: string, options?: RequestOptions) => {
		await request(path, options)
	},
	blob: async (path: string, options?: RequestOptions) =>
		(await request(path, options)).blob(),
}

export type { Query, RequestOptions }
