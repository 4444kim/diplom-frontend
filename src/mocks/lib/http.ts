export class MockHttpError extends Error {
	readonly status: number
	readonly code: string
	readonly fieldPath?: string

	constructor(
		status: number,
		code: string,
		message: string,
		fieldPath?: string,
	) {
		super(message)
		this.status = status
		this.code = code
		this.fieldPath = fieldPath
	}
}

export interface MockResult {
	status: number
	body?: unknown
	blob?: Blob
	fileName?: string
}

export function fail(
	status: number,
	code: string,
	message: string,
	fieldPath?: string,
): never {
	throw new MockHttpError(status, code, message, fieldPath)
}

export const notFound = (code: string, message = 'Не найдено') =>
	fail(404, code, message)

export const ok = <T>(data: T, status = 200): MockResult => ({
	status,
	body: { data },
})

export const noContent = (): MockResult => ({ status: 204 })

export const file = (blob: Blob, fileName: string): MockResult => ({
	status: 200,
	blob,
	fileName,
})

export function paginate<T>(items: T[], query: URLSearchParams): MockResult {
	const page = Math.max(1, Number(query.get('page') ?? 1) || 1)
	const pageSize = Math.min(
		100,
		Math.max(1, Number(query.get('page_size') ?? 20) || 20),
	)
	const total = items.length
	return {
		status: 200,
		body: {
			data: items.slice((page - 1) * pageSize, page * pageSize),
			total,
			page,
			page_size: pageSize,
			total_pages: Math.max(1, Math.ceil(total / pageSize)),
		},
	}
}
