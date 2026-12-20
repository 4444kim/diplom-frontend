import { z } from 'zod'
import { db } from '../db/store'
import { revokeUser } from '../lib/auth'
import { file, fail, noContent, ok } from '../lib/http'
import { route } from '../lib/router'
import { parseBody } from '../lib/validate'

const DELETE_CONFIRMATION = 'УДАЛИТЬ'

const deleteRequest = z.object({
	password: z.string().min(1, 'Введите пароль'),
	confirmation: z.literal(
		DELETE_CONFIRMATION,
		`Введите «${DELETE_CONFIRMATION}»`,
	),
})

const owned = <T extends { user_id: string }>(items: T[], userId: string) =>
	items.filter((item) => item.user_id === userId)

export const accountRoutes = [
	route('GET', '/me', ({ user }) =>
		ok({
			id: user.id,
			email: user.email,
			role: user.role,
			created_at: user.created_at,
		}),
	),
	route('GET', '/me/export', ({ user }) => {
		const payload = {
			account: { id: user.id, email: user.email, created_at: user.created_at },
			profiles: owned(db.profiles, user.id),
			analysis_runs: owned(db.runs, user.id),
			portfolios: owned(db.portfolios, user.id),
			watchlist: db.watchlist[user.id] ?? [],
			exported_at: new Date().toISOString(),
		}
		return file(
			new Blob([JSON.stringify(payload, null, 2)], {
				type: 'application/json',
			}),
			'investment-dss-export.json',
		)
	}),
	route('DELETE', '/me', ({ user, body }) => {
		const input = parseBody(deleteRequest, body)
		if (input.password !== user.password)
			fail(401, 'INVALID_PASSWORD', 'Неверный пароль', 'password')
		revokeUser(user.id)
		db.users = db.users.filter((item) => item.id !== user.id)
		db.profiles = db.profiles.filter((item) => item.user_id !== user.id)
		db.runs = db.runs.filter((item) => item.user_id !== user.id)
		const portfolioIds = new Set(
			owned(db.portfolios, user.id).map((item) => item.id),
		)
		db.portfolios = db.portfolios.filter((item) => item.user_id !== user.id)
		db.versions = db.versions.filter(
			(item) => !portfolioIds.has(item.portfolio_id),
		)
		db.optimizations = db.optimizations.filter(
			(item) => item.user_id !== user.id,
		)
		db.alerts = db.alerts.filter((item) => item.user_id !== user.id)
		db.reports = db.reports.filter((item) => item.user_id !== user.id)
		db.imports = db.imports.filter((item) => item.user_id !== user.id)
		delete db.watchlist[user.id]
		delete db.settings[user.id]
		return noContent()
	}),
]
