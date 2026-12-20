export type * from './contract.gen'

export interface Envelope<T> {
	data: T
}

export interface Page<T> {
	data: T[]
	total: number
	page: number
	page_size: number
	total_pages: number
}
