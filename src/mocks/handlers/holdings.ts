import { z } from 'zod'
import { db } from '../db/store'
import { pushAlert } from '../engine/factory'
import {
	assessHoldings,
	versionFromHoldings,
	type HoldingInput,
} from '../engine/holdings'
import { detail } from '../engine/portfolio'
import { nowIso } from '../lib/dates'
import { fail, ok } from '../lib/http'
import { idempotent } from '../lib/idempotency'
import { currentProfile } from '../lib/owned'
import { uuid } from '../lib/random'
import { route, type Context } from '../lib/router'
import { parseBody } from '../lib/validate'

const holding = z.object({
	ticker: z.string().trim().min(1, 'Укажите тикер').max(12).toUpperCase(),
	quantity: z.coerce.number(),
	avg_price: z.coerce.number(),
	currency: z.enum(['USD', 'KZT']),
	purchased_on: z.iso.date().nullable().optional(),
})

const holdingsRequest = z.object({
	positions: z
		.array(holding)
		.min(1, 'Добавьте хотя бы одну позицию')
		.max(40, 'Не больше 40 позиций'),
	cash_kzt: z.coerce
		.number()
		.min(0, 'Свободные средства не могут быть отрицательными'),
})

const saveRequest = holdingsRequest.extend({
	name: z.string().trim().min(1, 'Введите название').max(60),
})

function assess(context: Context, input: z.infer<typeof holdingsRequest>) {
	const profile = currentProfile(context)
	const rows: HoldingInput[] = input.positions.map((item) => ({
		ticker: item.ticker,
		quantity: item.quantity,
		avgPrice: item.avg_price,
		currency: item.currency,
		purchasedOn: item.purchased_on ?? null,
	}))
	return {
		rows,
		assessment: assessHoldings({
			rows,
			cash: input.cash_kzt,
			horizonMonths: profile?.horizon_months ?? 12,
			maxLossPct: profile?.max_loss_pct ?? null,
		}),
	}
}

export const holdingsRoutes = [
	route('POST', '/holdings/evaluate', (context) =>
		ok(assess(context, parseBody(holdingsRequest, context.body)).assessment),
	),
	route('POST', '/holdings', (context) => {
		const input = parseBody(saveRequest, context.body)
		const response = idempotent(context, 'holdings', () => {
			const { rows, assessment } = assess(context, input)
			if (!assessment.can_save)
				fail(
					422,
					'HOLDINGS_HAVE_ISSUES',
					'Исправьте строки с ошибками',
					'positions',
				)
			const portfolioId = uuid()
			const portfolio = {
				id: portfolioId,
				user_id: context.user.id,
				name: input.name,
				status: 'ACTIVE' as const,
				created_at: nowIso(),
				archived_at: null,
				origin_analysis_run_id: null,
				observation: {
					status: 'NOT_STARTED' as const,
					started_on: null,
					horizon_months: null,
					completed_on: null,
					start_value_kzt: null,
					end_value_kzt: null,
				},
			}
			db.portfolios.push(portfolio)
			db.versions.push(
				versionFromHoldings({
					portfolioId,
					rows,
					cash: input.cash_kzt,
					assessment,
				}),
			)
			pushAlert(db, {
				userId: context.user.id,
				category: 'PORTFOLIO',
				kind: 'portfolio.imported',
				title: `Добавлены существующие активы: «${input.name}»`,
				target: { type: 'portfolio', id: portfolioId },
				createdAt: nowIso(),
			})
			return detail(portfolio, db.versions)
		})
		return ok(response, 201)
	}),
]
