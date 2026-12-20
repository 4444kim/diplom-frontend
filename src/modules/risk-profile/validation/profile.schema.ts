import { z } from 'zod'

export const LIMITS = {
	capital: { min: 10_000, max: 1_000_000_000_000 },
	horizon: { min: 1, max: 120 },
	maxLoss: { min: 1, max: 50 },
	target: { min: 0, max: 100 },
} as const

const level = z.enum(['LOW', 'MEDIUM', 'HIGH'])
const choice = <T extends z.ZodType>(schema: T, message: string) =>
	schema.nullable().refine((value) => value !== null, message)

const required = (message: string) =>
	z
		.number(message)
		.nullable()
		.refine((value) => value !== null, message)

export const amountStepSchema = z
	.object({
		capital_kzt: required('Введите сумму').refine(
			(value) =>
				value === null ||
				(value >= LIMITS.capital.min && value <= LIMITS.capital.max),
			'Сумма — от 10 000 ₸',
		),
		has_reserve: z.boolean(),
		reserve_kzt: z.number().nullable(),
		horizon_months: required('Выберите срок').refine(
			(value) =>
				value === null ||
				(Number.isInteger(value) &&
					value >= LIMITS.horizon.min &&
					value <= LIMITS.horizon.max),
			'Срок — от 1 до 120 месяцев',
		),
		goal: choice(
			z.enum(['PRESERVE', 'INCOME', 'GROWTH', 'BEAT_DEPOSIT']),
			'Выберите цель',
		),
	})
	.superRefine((values, context) => {
		if (!values.has_reserve) return
		if (values.reserve_kzt === null || values.reserve_kzt <= 0)
			context.addIssue({
				code: 'custom',
				path: ['reserve_kzt'],
				message: 'Укажите размер резерва',
			})
		else if (
			values.capital_kzt !== null &&
			values.reserve_kzt >= values.capital_kzt
		)
			context.addIssue({
				code: 'custom',
				path: ['reserve_kzt'],
				message: 'Резерв должен быть меньше суммы',
			})
	})

export const riskStepSchema = z.object({
	loss_capacity: choice(level, 'Выберите вариант'),
	risk_willingness: choice(level, 'Выберите вариант'),
	max_loss_pct: required('Укажите допустимую потерю').refine(
		(value) =>
			value === null ||
			(value >= LIMITS.maxLoss.min && value <= LIMITS.maxLoss.max),
		'Допустимая потеря — от 1 до 50%',
	),
	target_annual_pct: z
		.number()
		.max(LIMITS.target.max, 'Цель — до 100% годовых')
		.nullable(),
	instrument_types: z
		.array(z.enum(['STOCK', 'ETF']))
		.min(1, 'Выберите хотя бы один тип инструментов'),
})

export type AmountStepValues = z.input<typeof amountStepSchema>
export type AmountStepOutput = z.output<typeof amountStepSchema>
export type RiskStepValues = z.input<typeof riskStepSchema>
export type RiskStepOutput = z.output<typeof riskStepSchema>
