import { z } from 'zod'
import { db, refreshCookie } from '../db/store'
import { defaultSettings } from '../engine/factory'
import {
	findByLogin,
	isStrongPassword,
	issueSession,
	normalizeEmail,
} from '../lib/auth'
import { nowIso } from '../lib/dates'
import { fail, noContent, ok } from '../lib/http'
import { uuid } from '../lib/random'
import { route } from '../lib/router'
import { parseBody } from '../lib/validate'

const credentials = z.object({
	email: z.string().trim().min(1, 'Введите email или логин').max(254),
	password: z.string().min(1, 'Введите пароль').max(128),
})

const registration = credentials.extend({
	email: z.email('Введите корректный email').max(254),
})

const resetRequest = z.object({ email: z.email('Введите корректный email') })

export const authRoutes = [
	route(
		'POST',
		'/auth/register',
		({ body }) => {
			const input = parseBody(registration, body)
			const email = normalizeEmail(input.email)
			if (!isStrongPassword(input.password))
				fail(
					422,
					'PASSWORD_WEAK',
					'Пароль: от 8 символов, буквы и цифры',
					'password',
				)
			if (db.users.some((user) => user.email === email))
				fail(409, 'EMAIL_TAKEN', 'Этот email уже зарегистрирован', 'email')
			const user = {
				id: uuid(),
				login: email,
				email,
				password: input.password,
				role: 'INVESTOR' as const,
				created_at: nowIso(),
			}
			db.users.push(user)
			db.settings[user.id] = defaultSettings()
			db.watchlist[user.id] = []
			return ok(issueSession(user), 201)
		},
		{ public: true },
	),
	route(
		'POST',
		'/auth/login',
		({ body }) => {
			const input = parseBody(credentials, body)
			const user = findByLogin(input.email)
			if (!user || user.password !== input.password)
				fail(401, 'INVALID_CREDENTIALS', 'Неверный логин или пароль')
			return ok(issueSession(user))
		},
		{ public: true },
	),
	route(
		'POST',
		'/auth/refresh',
		() => {
			const token = refreshCookie.get()
			const userId = token ? db.refresh[token] : undefined
			const user = db.users.find((item) => item.id === userId)
			if (!token || !user) {
				refreshCookie.clear()
				return fail(401, 'REFRESH_MISSING', 'Сессия завершена. Войдите снова.')
			}
			delete db.refresh[token]
			return ok(issueSession(user))
		},
		{ public: true },
	),
	route(
		'POST',
		'/auth/logout',
		() => {
			const token = refreshCookie.get()
			if (token) delete db.refresh[token]
			refreshCookie.clear()
			return noContent()
		},
		{ public: true },
	),
	route(
		'POST',
		'/auth/password-reset',
		({ body }) => {
			parseBody(resetRequest, body)
			return noContent()
		},
		{ public: true },
	),
]
