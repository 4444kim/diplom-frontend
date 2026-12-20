import { persist } from './db/store'
import { accountRoutes } from './handlers/account'
import { adminRoutes } from './handlers/admin'
import { analysisRoutes } from './handlers/analysis'
import { authRoutes } from './handlers/auth'
import { homeRoutes } from './handlers/home'
import { importRoutes } from './handlers/imports'
import { marketRoutes } from './handlers/market'
import { optimizationRoutes } from './handlers/optimizations'
import { holdingsRoutes } from './handlers/holdings'
import { portfolioRoutes } from './handlers/portfolios'
import { profileRoutes } from './handlers/profiles'
import { reportRoutes } from './handlers/reports'
import { systemRoutes } from './handlers/system'
import { userFromAuthorization } from './lib/auth'
import { fail, MockHttpError, type MockResult } from './lib/http'
import { uuid } from './lib/random'
import { matchRoute, type Context } from './lib/router'

const API_PREFIX = '/api/v1'
const MIN_LATENCY_MS = 180
const MAX_LATENCY_MS = 480

const routes = [
	...authRoutes,
	...accountRoutes,
	...profileRoutes,
	...marketRoutes,
	...systemRoutes,
	...analysisRoutes,
	...holdingsRoutes,
	...portfolioRoutes,
	...optimizationRoutes,
	...homeRoutes,
	...reportRoutes,
	...importRoutes,
	...adminRoutes,
]

function wait(signal: AbortSignal | null) {
	const duration =
		MIN_LATENCY_MS + Math.random() * (MAX_LATENCY_MS - MIN_LATENCY_MS)
	return new Promise<void>((resolve, reject) => {
		const timer = setTimeout(resolve, duration)
		signal?.addEventListener('abort', () => {
			clearTimeout(timer)
			reject(signal.reason)
		})
	})
}

function respond(result: MockResult) {
	if (result.blob)
		return new Response(result.blob, {
			status: result.status,
			headers: {
				'Content-Type': result.blob.type,
				'Content-Disposition': `attachment; filename="${result.fileName ?? 'file'}"`,
			},
		})
	if (result.body === undefined)
		return new Response(null, { status: result.status })
	return Response.json(result.body, { status: result.status })
}

function errorResponse(path: string, error: MockHttpError) {
	return Response.json(
		{
			status: error.status,
			code: error.code,
			message: error.message,
			request_id: uuid(),
			path,
			...(error.fieldPath ? { field_path: error.fieldPath } : {}),
		},
		{ status: error.status },
	)
}

async function readBody(request: Request) {
	const text = await request.text()
	if (!text) return undefined
	try {
		return JSON.parse(text) as unknown
	} catch {
		return fail(400, 'MALFORMED_JSON', 'Некорректное тело запроса')
	}
}

export async function mockFetch(input: RequestInfo | URL, init?: RequestInit) {
	const request = new Request(input, init)
	await wait(request.signal)
	const url = new URL(request.url)
	const path = url.pathname.replace(API_PREFIX, '')
	try {
		const matched = matchRoute(routes, request.method, path)
		if (!matched) return fail(404, 'NOT_FOUND', 'Маршрут не найден')
		const user = userFromAuthorization(request.headers.get('Authorization'))
		if (!matched.route.public && !user)
			fail(401, 'UNAUTHORIZED', 'Нужно войти в аккаунт')
		const context: Context = {
			params: matched.params,
			query: url.searchParams,
			body: await readBody(request),
			idempotencyKey: request.headers.get('Idempotency-Key'),
			get user() {
				return user ?? fail(401, 'UNAUTHORIZED', 'Нужно войти в аккаунт')
			},
		}
		const result = matched.route.handle(context)
		persist()
		return respond(result)
	} catch (error) {
		if (error instanceof MockHttpError)
			return errorResponse(url.pathname, error)
		throw error
	}
}
