import { z } from 'zod'
import { handleMockRequest } from './mock/mock-api'

export class ApiError extends Error {
  constructor(message: string, readonly status?: number, readonly requestId?: string) { super(message); this.name = 'ApiError' }
}

export const API_TIMEOUT_MS = 15_000
export const SESSION_UNAUTHORIZED_EVENT = 'investment-dss:session-unauthorized'

// Demo mode: every request is answered in the browser by shared/api/mock. No network calls.
const MOCK_LATENCY_MS = 250

function headerRecord(headers: HeadersInit | undefined) {
  const record: Record<string, string> = {}
  new Headers(headers).forEach((value, key) => { record[key] = value })
  return record
}

function parseBody(body: BodyInit | null | undefined) {
  if (typeof body !== 'string') return {}
  try { return JSON.parse(body) as Record<string, unknown> } catch { return {} }
}

export async function request<T>(path: string, schema: z.ZodType<T>, options: RequestInit = {}): Promise<T> {
  const timeout = AbortSignal.timeout(API_TIMEOUT_MS)
  function throwIfAborted() {
    if (options.signal?.aborted) options.signal.throwIfAborted()
    if (timeout.aborted) throw new ApiError('Сервис не ответил вовремя. Повторите попытку.')
  }

  await new Promise<void>(resolve => setTimeout(resolve, MOCK_LATENCY_MS))
  throwIfAborted()
  const url = new URL(path, 'http://mock.local')
  const response = handleMockRequest({ method: (options.method ?? 'GET').toUpperCase(), path: url.pathname, query: url.searchParams, body: parseBody(options.body), headers: headerRecord(options.headers) })
  const ok = response.status >= 200 && response.status < 300
  if (response.status === 401 && path !== '/session' && !path.startsWith('/auth/') && !path.startsWith('/service/')) {
    window.dispatchEvent(new Event(SESSION_UNAUTHORIZED_EVENT))
  }
  const body = structuredClone(response.body)
  if (!ok) {
    const parsed = z.object({ requestId: z.string().max(200).optional() }).safeParse(body)
    const messages: Partial<Record<number, string>> = {
      400: 'Сервис не принял запрос. Проверьте параметры.',
      401: 'Необходим вход в аккаунт.',
      403: 'У аккаунта нет доступа к этому действию.',
      404: 'Запрошенные данные не найдены.',
      409: 'Данные изменились или операция уже выполнена. Обновите экран.',
      422: 'Некоторые параметры не прошли проверку сервиса.',
      429: 'Слишком много запросов. Повторите позже.',
    }
    const message = messages[response.status] ?? `Сервис вернул ошибку (${response.status}). Попробуйте ещё раз.`
    throw new ApiError(message, response.status, parsed.success ? parsed.data.requestId : undefined)
  }
  const parsed = schema.safeParse(body)
  if (!parsed.success) throw new ApiError('Формат ответа сервиса не соответствует ожидаемому.')
  return parsed.data
}

// Demo files are blob: URLs created in this page; images are served from /public.
export function resolveApiFileUrl(value: string | null | undefined) {
  if (!value) return undefined
  try {
    const url = new URL(value, window.location.origin)
    return ['blob:', 'http:', 'https:'].includes(url.protocol) && url.origin === window.location.origin ? url.href : undefined
  } catch {
    return undefined
  }
}

export function resolveApiImageUrl(value: string | null | undefined) {
  if (!value?.trim()) return undefined
  try {
    const url = new URL(value, window.location.origin)
    if (url.username || url.password || (url.protocol !== 'https:' && url.origin !== window.location.origin)) return undefined
    return url.href
  } catch {
    return undefined
  }
}
