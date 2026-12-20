import { db, refreshCookie } from '../db/store'
import type { UserRecord } from '../db/types'
import { uuid } from './random'

const ACCESS_TTL_SECONDS = 900

export function issueSession(user: UserRecord) {
	const accessToken = `mock.${uuid()}`
	const refreshToken = uuid()
	db.access[accessToken] = {
		user_id: user.id,
		expires_at: Date.now() + ACCESS_TTL_SECONDS * 1000,
	}
	db.refresh[refreshToken] = user.id
	refreshCookie.set(refreshToken)
	return {
		access_token: accessToken,
		expires_in: ACCESS_TTL_SECONDS,
		user: { id: user.id, email: user.email, role: user.role },
	}
}

export function userFromAuthorization(header: string | null) {
	const token = header?.replace(/^Bearer\s+/i, '')
	const session = token ? db.access[token] : undefined
	if (!session || session.expires_at < Date.now()) return null
	return db.users.find((user) => user.id === session.user_id) ?? null
}

export function revokeUser(userId: string) {
	for (const [token, session] of Object.entries(db.access))
		if (session.user_id === userId) delete db.access[token]
	for (const [token, owner] of Object.entries(db.refresh))
		if (owner === userId) delete db.refresh[token]
	refreshCookie.clear()
}

export const isStrongPassword = (password: string) =>
	password.length >= 8 && /\p{L}/u.test(password) && /\d/.test(password)

export const normalizeEmail = (email: string) => email.trim().toLowerCase()

export function findByLogin(identifier: string) {
	const value = normalizeEmail(identifier)
	return db.users.find((user) => user.login === value || user.email === value)
}
