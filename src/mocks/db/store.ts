import { seed } from './seed'
import type { MockDb } from './types'

const STORAGE_KEY = 'investment-dss.mock-db'
const REFRESH_KEY = 'investment-dss.mock-refresh'
const SCHEMA_VERSION = 9

function load(): MockDb {
	try {
		const raw = localStorage.getItem(STORAGE_KEY)
		const stored = raw ? (JSON.parse(raw) as MockDb) : null
		if (stored?.version === SCHEMA_VERSION) return stored
	} catch {
		localStorage.removeItem(STORAGE_KEY)
	}
	return seed(SCHEMA_VERSION)
}

export const db: MockDb = load()

export function persist() {
	localStorage.setItem(STORAGE_KEY, JSON.stringify(db))
}

export const refreshCookie = {
	get: () => localStorage.getItem(REFRESH_KEY),
	set: (token: string) => localStorage.setItem(REFRESH_KEY, token),
	clear: () => localStorage.removeItem(REFRESH_KEY),
}
