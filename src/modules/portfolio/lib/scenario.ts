import type {
	PortfolioResponse,
	ScenarioRequest,
	VersionResponse,
} from '@/shared/api/contract'

/**
 * Черновик изменения портфеля. Канонические данные — суммы позиций в тенге и
 * дополнительный капитал; свободные средства и доли выводятся из них.
 * Сохранённый портфель не меняется, пока пользователь не сохранит версию.
 */
export interface DraftPosition {
	ticker: string
	name: string
	/** Сумма по текущим ценам до изменения; 0 — новая позиция. */
	baseAmount: number
	amount: number
}

export interface ScenarioDraft {
	portfolioId: string
	baseVersionId: string
	baseCash: number
	extraCapital: number
	positions: DraftPosition[]
	/** Версия, чей состав восстанавливается (Flow 13.4). */
	restoredFrom?: string
}

/** Откуда берутся деньги на покупку. */
export type FundingSource = 'cash' | 'extra' | 'rebalance'
/** Куда идут деньги после продажи. */
export type FreedFunds = 'cash' | 'rebalance'

export const fundingLabels: Record<
	FundingSource,
	{ label: string; text: string }
> = {
	cash: {
		label: 'Свободные средства',
		text: 'Покупка за счёт денег, которые уже есть в портфеле.',
	},
	extra: {
		label: 'Дополнительный капитал',
		text: 'Вы вносите новые деньги. Они не считаются доходом при сравнении с депозитом.',
	},
	rebalance: {
		label: 'Перераспределение',
		text: 'Остальные позиции пропорционально уменьшаются на эту сумму.',
	},
}

export const freedLabels: Record<FreedFunds, { label: string; text: string }> =
	{
		cash: {
			label: 'Оставить свободными',
			text: 'Деньги останутся в портфеле как свободные средства без риска и дохода.',
		},
		rebalance: {
			label: 'Распределить по остальным',
			text: 'Остальные позиции пропорционально увеличатся.',
		},
	}

const EPS = 0.5

export function draftFromPortfolio(
	portfolio: PortfolioResponse,
): ScenarioDraft {
	return {
		portfolioId: portfolio.id,
		baseVersionId: portfolio.version_id,
		baseCash: Number(portfolio.cash_kzt),
		extraCapital: 0,
		positions: portfolio.positions.map((position) => ({
			ticker: position.ticker,
			name: position.name,
			baseAmount: Number(position.value_kzt),
			amount: Number(position.value_kzt),
		})),
	}
}

/**
 * Состав прежней версии по текущей стоимости: доли старой версии умножаются на
 * сегодняшнюю стоимость портфеля, остаток становится свободными средствами.
 */
export function draftFromVersion(
	portfolio: PortfolioResponse,
	version: VersionResponse,
): ScenarioDraft {
	const base = draftFromPortfolio(portfolio)
	const total = baseTotal(base)
	const targets = new Map(
		version.positions.map((item) => [item.ticker, item.weight]),
	)
	const current = base.positions.map((item) => ({
		...item,
		amount: (targets.get(item.ticker) ?? 0) * total,
	}))
	const added = version.positions
		.filter(
			(item) =>
				!base.positions.some((position) => position.ticker === item.ticker),
		)
		.map((item) => ({
			ticker: item.ticker,
			name: item.name,
			baseAmount: 0,
			amount: item.weight * total,
		}))
	return {
		...base,
		positions: [...current, ...added],
		restoredFrom: version.id,
	}
}

export const invested = (draft: ScenarioDraft) =>
	draft.positions.reduce((total, item) => total + item.amount, 0)

export const baseTotal = (draft: ScenarioDraft) =>
	draft.positions.reduce((total, item) => total + item.baseAmount, 0) +
	draft.baseCash

export const totalOf = (draft: ScenarioDraft) =>
	baseTotal(draft) + draft.extraCapital

/** Свободные средства: всё, что не вложено в позиции. Отрицательное — ошибка черновика. */
export const cashOf = (draft: ScenarioDraft) => totalOf(draft) - invested(draft)

export const weightOf = (draft: ScenarioDraft, amount: number) => {
	const total = totalOf(draft)
	return total ? amount / total : 0
}

export function isDirty(draft: ScenarioDraft) {
	return (
		draft.extraCapital > EPS ||
		draft.positions.some(
			(item) => Math.abs(item.amount - item.baseAmount) > EPS,
		)
	)
}

/** Уменьшить (delta < 0) или увеличить (delta > 0) прочие позиции пропорционально их размеру. */
function spread(
	positions: DraftPosition[],
	except: string,
	delta: number,
): DraftPosition[] {
	const others = positions.filter(
		(item) => item.ticker !== except && item.amount > 0,
	)
	const pool = others.reduce((total, item) => total + item.amount, 0)
	if (!pool) return positions
	return positions.map((item) =>
		item.ticker === except || item.amount <= 0
			? item
			: {
					...item,
					amount: Math.max(item.amount + (delta * item.amount) / pool, 0),
				},
	)
}

export function addAsset(
	draft: ScenarioDraft,
	input: {
		ticker: string
		name: string
		amount: number
		source: FundingSource
	},
): ScenarioDraft {
	const existing = draft.positions.find((item) => item.ticker === input.ticker)
	const positions = existing
		? draft.positions.map((item) =>
				item.ticker === input.ticker
					? { ...item, amount: item.amount + input.amount }
					: item,
			)
		: [
				...draft.positions,
				{
					ticker: input.ticker,
					name: input.name,
					baseAmount: 0,
					amount: input.amount,
				},
			]
	if (input.source === 'extra')
		return {
			...draft,
			positions,
			extraCapital: draft.extraCapital + input.amount,
		}
	if (input.source === 'rebalance')
		return {
			...draft,
			positions: spread(positions, input.ticker, -input.amount),
		}
	return { ...draft, positions }
}

export function removeAsset(
	draft: ScenarioDraft,
	ticker: string,
	freed: FreedFunds,
): ScenarioDraft {
	const target = draft.positions.find((item) => item.ticker === ticker)
	if (!target) return draft
	const zeroed = draft.positions.map((item) =>
		item.ticker === ticker ? { ...item, amount: 0 } : item,
	)
	const positions =
		freed === 'rebalance' ? spread(zeroed, ticker, target.amount) : zeroed
	return {
		...draft,
		positions: positions.filter(
			(item) => item.baseAmount > 0 || item.amount > 0,
		),
	}
}

/** Новая сумма позиции; разницу покрывают свободные средства или остальные позиции. */
export function setAmount(
	draft: ScenarioDraft,
	ticker: string,
	amount: number,
	funding: 'cash' | 'rebalance',
): ScenarioDraft {
	const target = draft.positions.find((item) => item.ticker === ticker)
	if (!target) return draft
	const next = Math.max(amount, 0)
	const positions = draft.positions.map((item) =>
		item.ticker === ticker ? { ...item, amount: next } : item,
	)
	return {
		...draft,
		positions:
			funding === 'rebalance'
				? spread(positions, ticker, target.amount - next)
				: positions,
	}
}

export const setWeight = (
	draft: ScenarioDraft,
	ticker: string,
	weightPct: number,
	funding: 'cash' | 'rebalance',
) => setAmount(draft, ticker, (weightPct / 100) * totalOf(draft), funding)

/** Восстановить позицию, исключённую в сценарии. */
export function restoreAsset(
	draft: ScenarioDraft,
	ticker: string,
): ScenarioDraft {
	return {
		...draft,
		positions: draft.positions.map((item) =>
			item.ticker === ticker ? { ...item, amount: item.baseAmount } : item,
		),
	}
}

export interface DraftIssue {
	field: 'cash' | 'positions'
	message: string
}

export function validate(draft: ScenarioDraft): DraftIssue[] {
	const issues: DraftIssue[] = []
	const cash = cashOf(draft)
	if (cash < -EPS)
		issues.push({
			field: 'cash',
			message: `Не хватает ${Math.round(-cash).toLocaleString('ru-RU')} ₸: уменьшите другие позиции, выберите перераспределение или добавьте капитал.`,
		})
	if (!draft.positions.some((item) => item.amount > EPS))
		issues.push({
			field: 'positions',
			message: 'В портфеле должна остаться хотя бы одна позиция.',
		})
	return issues
}

export function toRequest(draft: ScenarioDraft): ScenarioRequest {
	return {
		base_version_id: draft.baseVersionId,
		positions: draft.positions
			.filter((item) => item.amount > EPS)
			.map((item) => ({
				ticker: item.ticker,
				amount_kzt: item.amount.toFixed(2),
			})),
		cash_kzt: Math.max(cashOf(draft), 0).toFixed(2),
	}
}
