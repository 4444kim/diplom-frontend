import type { ErrorResponse } from './contract'

const fallbackMessages: Record<number, string> = {
	0: 'Нет соединения с сервисом. Проверьте сеть и повторите.',
	400: 'Проверьте введённые данные.',
	401: 'Войдите в аккаунт, чтобы продолжить.',
	403: 'Недостаточно прав для этого действия.',
	404: 'Данные не найдены.',
	409: 'Данные изменились. Обновите страницу.',
	413: 'Файл слишком большой.',
	422: 'Проверьте введённые данные.',
	429: 'Слишком много запросов. Подождите немного.',
}

export class ApiError extends Error {
	readonly status: number
	readonly code: string
	readonly requestId: string | null
	readonly fieldPath: string | null
	readonly details: ErrorResponse['details']

	constructor(status: number, body?: Partial<ErrorResponse>) {
		super(
			body?.message ??
				fallbackMessages[status] ??
				'Сервис временно недоступен. Повторите позже.',
		)
		this.name = 'ApiError'
		this.status = status
		this.code = body?.code ?? (status === 0 ? 'NETWORK_ERROR' : 'UNKNOWN')
		this.requestId = body?.request_id ?? null
		this.fieldPath = body?.field_path ?? null
		this.details = body?.details
	}
}

export function isApiError(error: unknown): error is ApiError {
	return error instanceof ApiError
}

export function errorMessage(error: unknown) {
	if (isApiError(error)) return error.message
	return 'Что-то пошло не так. Повторите попытку.'
}
