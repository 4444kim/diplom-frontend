import { db } from '../db/store'
import { MODEL_VERSION } from '../engine/factory'
import { runStatus } from '../engine/runs'
import { fail, ok } from '../lib/http'
import { route, type Context } from '../lib/router'
import { freshness } from './system'

const statuses = [
	'READY',
	'INFEASIBLE',
	'INSUFFICIENT_DATA',
	'FAILED',
	'CANCELLED',
	'RUNNING',
	'QUEUED',
] as const

function requireAdmin(context: Context) {
	if (context.user.role !== 'ADMIN')
		fail(403, 'FORBIDDEN', 'Раздел доступен только администратору')
}

export const adminRoutes = [
	route('GET', '/admin/overview', (context) => {
		requireAdmin(context)
		const runs = db.runs.map((run) => runStatus(run))
		return ok({
			users_count: db.users.length,
			investors_count: db.users.filter((user) => user.role === 'INVESTOR')
				.length,
			active_portfolios_count: db.portfolios.filter(
				(item) => item.status === 'ACTIVE',
			).length,
			runs_count: runs.length,
			runs_by_status: statuses.map((status) => ({
				status,
				count: runs.filter((item) => item === status).length,
			})),
			model_version: MODEL_VERSION,
			data: freshness(),
		})
	}),
	route('GET', '/admin/users', (context) => {
		requireAdmin(context)
		return ok(
			db.users
				.map((user) => {
					const runs = db.runs.filter((run) => run.user_id === user.id)
					return {
						id: user.id,
						email: user.email,
						role: user.role,
						created_at: user.created_at,
						has_profile: db.profiles.some(
							(profile) => profile.user_id === user.id,
						),
						runs_count: runs.length,
						portfolios_count: db.portfolios.filter(
							(item) => item.user_id === user.id,
						).length,
						last_run_at:
							runs
								.map((run) => run.created_at)
								.sort()
								.at(-1) ?? null,
					}
				})
				.sort((left, right) => left.email.localeCompare(right.email)),
		)
	}),
]
