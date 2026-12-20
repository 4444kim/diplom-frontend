import type {
	CreateProfileRequest,
	ProfileResponse,
} from '@/shared/api/contract'
import type {
	AmountStepOutput,
	AmountStepValues,
	RiskStepOutput,
	RiskStepValues,
} from '../validation/profile.schema'

export const HORIZON_PRESETS = [1, 6, 12, 24, 36] as const
export const MAX_LOSS_PRESETS = [5, 10, 15, 20, 30] as const

export const instrumentTypeLabels = {
	STOCK: 'Акции',
	ETF: 'ETF',
} as const

export function investable(
	values: Pick<AmountStepValues, 'capital_kzt' | 'has_reserve' | 'reserve_kzt'>,
) {
	if (values.capital_kzt === null) return null
	const reserve = values.has_reserve ? (values.reserve_kzt ?? 0) : 0
	return Math.max(0, values.capital_kzt - reserve)
}

export function amountDefaults(
	profile?: ProfileResponse | null,
): AmountStepValues {
	const reserve = profile ? Number(profile.reserve_kzt) : 0
	return {
		capital_kzt: profile ? Number(profile.capital_kzt) : null,
		has_reserve: reserve > 0,
		reserve_kzt: reserve > 0 ? reserve : null,
		horizon_months: profile?.horizon_months ?? 12,
		goal: profile?.goal ?? null,
	}
}

export function riskDefaults(profile?: ProfileResponse | null): RiskStepValues {
	return {
		loss_capacity: profile?.loss_capacity ?? null,
		risk_willingness: profile?.risk_willingness ?? null,
		max_loss_pct: profile?.max_loss_pct ?? 15,
		target_annual_pct: profile?.target_annual_pct ?? null,
		instrument_types: profile?.instrument_types ?? ['STOCK', 'ETF'],
	}
}

export function toRequest(
	amount: AmountStepOutput,
	risk: RiskStepOutput,
): CreateProfileRequest {
	return {
		capital_kzt: amount.capital_kzt,
		reserve_kzt: amount.has_reserve ? (amount.reserve_kzt ?? 0) : 0,
		horizon_months: amount.horizon_months,
		max_loss_pct: risk.max_loss_pct,
		target_annual_pct: risk.target_annual_pct,
		instrument_types: risk.instrument_types,
		goal: amount.goal,
		loss_capacity: risk.loss_capacity,
		risk_willingness: risk.risk_willingness,
	}
}

type Goal = NonNullable<ProfileResponse['goal']>
type Level = NonNullable<ProfileResponse['loss_capacity']>

export const goalLabels: Record<Goal, { label: string; text: string }> = {
	PRESERVE: {
		label: 'Сохранить деньги',
		text: 'Главное — не потерять. Доходность вторична.',
	},
	BEAT_DEPOSIT: {
		label: 'Обогнать депозит',
		text: 'Получить больше, чем дал бы банковский вклад за тот же срок.',
	},
	INCOME: {
		label: 'Регулярный доход',
		text: 'Дивиденды и купоны важнее роста цены.',
	},
	GROWTH: {
		label: 'Рост капитала',
		text: 'Готовность к колебаниям ради большей доходности в долгую.',
	},
}

export const capacityLabels: Record<Level, { label: string; text: string }> = {
	LOW: {
		label: 'Потеря заметно ударит по бюджету',
		text: 'Эти деньги могут понадобиться, других сбережений мало.',
	},
	MEDIUM: {
		label: 'Неприятно, но переживу',
		text: 'Есть другие сбережения, но потеря отложит планы.',
	},
	HIGH: {
		label: 'Почти не повлияет',
		text: 'Это свободные деньги, жизнь от них не зависит.',
	},
}

export const willingnessLabels: Record<Level, { label: string; text: string }> =
	{
		LOW: {
			label: 'Продам, чтобы остановить потери',
			text: 'Если портфель упадёт на 10 %, я скорее выйду.',
		},
		MEDIUM: {
			label: 'Подожду восстановления',
			text: 'Просадка тревожит, но я ничего не буду делать.',
		},
		HIGH: {
			label: 'Докуплю по низкой цене',
			text: 'Падение — возможность, а не повод для паники.',
		},
	}

/** Обычный верхний предел допустимой потери для сочетания способности и готовности. */
const LOSS_CEILING: Record<Level, number> = { LOW: 10, MEDIUM: 20, HIGH: 35 }
const rank: Record<Level, number> = { LOW: 0, MEDIUM: 1, HIGH: 2 }

/**
 * Предупреждение о несогласованных ответах. Система ничего не меняет сама:
 * пользователь видит расхождение и решает, оставить ли свой лимит.
 */
export function riskConsistency(input: {
	maxLossPct: number | null | undefined
	capacity: Level | null | undefined
	willingness: Level | null | undefined
	goal?: Goal | null
}): string | null {
	const { maxLossPct, capacity, willingness, goal } = input
	if (!maxLossPct || !capacity || !willingness) return null
	const weaker = rank[capacity] <= rank[willingness] ? capacity : willingness
	const ceiling = LOSS_CEILING[weaker]
	if (maxLossPct > ceiling)
		return `Лимит ${maxLossPct} % выше, чем обычно выбирают при таких ответах (до ${ceiling} %). Решение за вами, но оцените, что потерю придётся пережить на деле.`
	if (goal === 'PRESERVE' && maxLossPct > 10)
		return 'Цель — сохранить деньги, а допустимая потеря выше 10 %. Возможно, стоит снизить лимит.'
	if (goal === 'GROWTH' && maxLossPct < 5)
		return 'Для цели «рост капитала» лимит ниже 5 % оставит мало подходящих активов: анализ может не найти портфель.'
	return null
}
