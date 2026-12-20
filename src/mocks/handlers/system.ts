import type {
	DataSourceResponse,
	DataFreshnessResponse,
} from '@/shared/api/contract'
import { z } from 'zod'
import { db } from '../db/store'
import { depositRate } from '../engine/deposit'
import { defaultSettings, MODEL_VERSION } from '../engine/factory'
import { addMonths, businessDaysAgo, timestamp, today } from '../lib/dates'
import { noContent, notFound, ok, paginate } from '../lib/http'
import { omit } from '../lib/object'
import { route } from '../lib/router'
import { parseBody } from '../lib/validate'

export function dataSources(): DataSourceResponse[] {
	const date = today()
	return [
		{
			key: 'MARKET_BARS',
			provider: 'TEST',
			status: 'OK',
			data_as_of: date,
			last_success_at: timestamp(date, 22),
			last_attempt_at: timestamp(date, 22),
			last_error_code: null,
		},
		{
			key: 'FX_RATES',
			provider: 'NBRK',
			status: 'OK',
			data_as_of: date,
			last_success_at: timestamp(date, 12),
			last_attempt_at: timestamp(date, 12),
			last_error_code: null,
		},
	]
}

export function freshness(): DataFreshnessResponse {
	return {
		status: 'OK',
		data_as_of: today(),
		is_test: true,
		sources: dataSources(),
	}
}

const updateSettings = z.object({
	settings: z
		.array(
			z.object({
				category: z.enum(['ANALYSIS', 'PORTFOLIO', 'DATA']),
				enabled: z.boolean(),
			}),
		)
		.min(1),
})

export const systemRoutes = [
	route('GET', '/data-sources', () => ok(dataSources())),
	route('GET', '/deposit-rate', () => ok(depositRate())),
	route('GET', '/model-info', () =>
		ok({
			model_version: MODEL_VERSION,
			model_type: 'Градиентный бустинг доходности + оптимизация CVaR',
			trained_period: {
				from: addMonths(today(), -60),
				to: businessDaysAgo(20),
			},
			description:
				'Модель оценивает ожидаемую доходность и риск каждого актива по истории цен, волатильности и макрофакторам. Оптимизатор подбирает доли так, чтобы оценка потерь не превышала ваш лимит.',
			limitations: [
				'Оценки строятся по прошлым данным и не гарантируют будущий результат.',
				'Резкие рыночные события могут выйти за пределы прогнозного диапазона.',
				'Комиссии брокера и налоги не учитываются.',
				'Сейчас используются тестовые котировки.',
			],
			is_test: true,
		}),
	),
	route('GET', '/alerts', ({ user, query }) => {
		const category = query.get('category')
		const unread = query.get('unread') === 'true'
		const items = db.alerts
			.filter((alert) => alert.user_id === user.id)
			.filter((alert) => !category || alert.category === category)
			.filter((alert) => !unread || !alert.read_at)
			.sort((left, right) => right.created_at.localeCompare(left.created_at))
			.map((alert) => omit(alert, ['user_id']))
		return paginate(items, query)
	}),
	route('GET', '/alerts/unread-count', ({ user }) =>
		ok({
			unread: db.alerts.filter(
				(alert) => alert.user_id === user.id && !alert.read_at,
			).length,
		}),
	),
	route('POST', '/alerts/read-all', ({ user }) => {
		const now = new Date().toISOString()
		for (const alert of db.alerts)
			if (alert.user_id === user.id && !alert.read_at) alert.read_at = now
		return noContent()
	}),
	route('POST', '/alerts/:alertId/read', ({ user, params }) => {
		const alert =
			db.alerts.find(
				(item) => item.id === params.alertId && item.user_id === user.id,
			) ?? notFound('ALERT_NOT_FOUND', 'Событие не найдено')
		alert.read_at ??= new Date().toISOString()
		return noContent()
	}),
	route('GET', '/notification-settings', ({ user }) =>
		ok((db.settings[user.id] ??= defaultSettings())),
	),
	route('PATCH', '/notification-settings', ({ user, body }) => {
		const input = parseBody(updateSettings, body)
		const current = (db.settings[user.id] ??= defaultSettings())
		db.settings[user.id] = current.map(
			(setting) =>
				input.settings.find((item) => item.category === setting.category) ??
				setting,
		)
		return ok(db.settings[user.id])
	}),
]
