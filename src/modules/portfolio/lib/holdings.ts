import type { HoldingsRequest } from '@/shared/api/contract'

/** Строка ручного ввода. Поля хранятся как введены, чтобы не терять незавершённый ввод. */
export interface HoldingDraft {
	key: string
	ticker: string
	quantity: number | null
	avgPrice: number | null
	currency: 'USD' | 'KZT'
	purchasedOn: string
}

export interface HoldingsDraft {
	name: string
	rows: HoldingDraft[]
	cash: number | null
}

export const emptyRow = (): HoldingDraft => ({
	key: crypto.randomUUID(),
	ticker: '',
	quantity: null,
	avgPrice: null,
	currency: 'USD',
	purchasedOn: '',
})

export const emptyDraft = (): HoldingsDraft => ({
	name: 'Мои активы',
	rows: [emptyRow()],
	cash: null,
})

/** Строка готова к оценке, когда заполнены тикер, количество и цена. */
export const isFilled = (row: HoldingDraft) =>
	row.ticker.trim() !== '' && row.quantity !== null && row.avgPrice !== null

export const isTouched = (draft: HoldingsDraft) =>
	draft.rows.some(
		(row) => row.ticker || row.quantity !== null || row.avgPrice !== null,
	) || (draft.cash ?? 0) > 0

/** Запрос на оценку из заполненных строк; индексы ответа совпадают с `filled`. */
export function toHoldingsRequest(draft: HoldingsDraft): {
	request: HoldingsRequest | null
	filled: HoldingDraft[]
} {
	const filled = draft.rows.filter(isFilled)
	if (!filled.length) return { request: null, filled }
	return {
		filled,
		request: {
			positions: filled.map((row) => ({
				ticker: row.ticker.trim().toUpperCase(),
				quantity: String(row.quantity),
				avg_price: String(row.avgPrice),
				currency: row.currency,
				purchased_on: row.purchasedOn || null,
			})),
			cash_kzt: String(draft.cash ?? 0),
		},
	}
}
