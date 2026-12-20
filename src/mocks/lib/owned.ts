import { db } from '../db/store'
import type { Context } from './router'
import { notFound } from './http'

export function ownedPortfolio(
	context: Context,
	id = context.params.portfolioId,
) {
	return (
		db.portfolios.find(
			(portfolio) =>
				portfolio.id === id && portfolio.user_id === context.user.id,
		) ?? notFound('PORTFOLIO_NOT_FOUND', 'Портфель не найден')
	)
}

export function ownedRun(context: Context, id = context.params.runId) {
	return (
		db.runs.find((run) => run.id === id && run.user_id === context.user.id) ??
		notFound('RUN_NOT_FOUND', 'Анализ не найден')
	)
}

export function currentProfile(context: Context) {
	return db.profiles
		.filter((profile) => profile.user_id === context.user.id)
		.sort((left, right) => right.version - left.version)[0]
}
