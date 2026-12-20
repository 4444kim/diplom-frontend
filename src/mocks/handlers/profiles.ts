import { z } from 'zod'
import { db } from '../db/store'
import { buildProfile } from '../engine/factory'
import { nowIso } from '../lib/dates'
import { fail, ok } from '../lib/http'
import { omit } from '../lib/object'
import { currentProfile } from '../lib/owned'
import { route } from '../lib/router'
import { parseBody } from '../lib/validate'

const createProfile = z.object({
	capital_kzt: z
		.number('Введите сумму')
		.min(10_000, 'Сумма — от 10 000 ₸')
		.max(1_000_000_000_000, 'Сумма слишком большая'),
	reserve_kzt: z.number().min(0, 'Резерв не может быть отрицательным'),
	horizon_months: z
		.number()
		.int('Срок — целое число месяцев')
		.min(1, 'Срок — от 1 месяца')
		.max(120, 'Срок — до 120 месяцев'),
	max_loss_pct: z
		.number()
		.min(1, 'Допустимая потеря — от 1%')
		.max(50, 'Допустимая потеря — до 50%'),
	target_annual_pct: z
		.number()
		.min(0)
		.max(100, 'Цель — до 100% годовых')
		.nullable()
		.optional(),
	instrument_types: z
		.array(z.enum(['STOCK', 'ETF']))
		.min(1, 'Выберите хотя бы один тип инструментов'),
	goal: z
		.enum(['PRESERVE', 'INCOME', 'GROWTH', 'BEAT_DEPOSIT'])
		.nullable()
		.optional(),
	loss_capacity: z.enum(['LOW', 'MEDIUM', 'HIGH']).nullable().optional(),
	risk_willingness: z.enum(['LOW', 'MEDIUM', 'HIGH']).nullable().optional(),
})

const view = <T extends { user_id: string }>(profile: T) =>
	omit(profile, ['user_id'])

export const profileRoutes = [
	route('GET', '/profiles/current', (context) => {
		const profile = currentProfile(context)
		return ok(profile ? view(profile) : null)
	}),
	route('GET', '/profiles', ({ user }) =>
		ok(
			db.profiles
				.filter((profile) => profile.user_id === user.id)
				.sort((left, right) => right.version - left.version)
				.map(view),
		),
	),
	route('POST', '/profiles', (context) => {
		const input = parseBody(createProfile, context.body)
		if (input.reserve_kzt >= input.capital_kzt)
			fail(
				422,
				'RESERVE_EXCEEDS_CAPITAL',
				'Резерв должен быть меньше суммы',
				'reserve_kzt',
			)
		const version = (currentProfile(context)?.version ?? 0) + 1
		const profile = buildProfile(context.user.id, version, input, nowIso())
		db.profiles.push(profile)
		return ok(view(profile), 201)
	}),
]
