import type {
	DepositComparisonResponse,
	DepositExpectationResponse,
	DepositObservedResponse,
	DepositRateResponse,
	IntervalResponse,
} from '@/shared/api/contract'
import { addMonths } from '../lib/dates'
import { kzt, round } from '../lib/money'

/**
 * Тестовая ставка депозитного ориентира. Реальную ставку должен отдавать backend
 * из выбранного источника (например, средневзвешенные ставки по депозитам НБРК).
 */
const RATE_ANNUAL_PCT = 14.5
const RATE_AS_OF = '2026-12-01'

export function depositRate(): DepositRateResponse {
	return {
		rate_annual_pct: RATE_ANNUAL_PCT,
		capitalization: 'MONTHLY',
		currency: 'KZT',
		source: 'Тестовая ставка стенда. В рабочей версии — ставка по сберегательным депозитам в тенге из источника backend',
		as_of: RATE_AS_OF,
		is_test: true,
	}
}

const monthlyRate = () => RATE_ANNUAL_PCT / 100 / 12

/** Доход депозита за целое число месяцев с ежемесячной капитализацией, %. */
export function depositReturnPct(months: number) {
	return round(((1 + monthlyRate()) ** Math.max(months, 0) - 1) * 100, 2)
}

/** Сколько полных месяцев прошло между датами: проценты начисляются только за полный месяц. */
export function fullMonthsBetween(from: string, to: string) {
	let months = 0
	while (addMonths(from, months + 1) <= to) months += 1
	return months
}

export function verdictOf(
	advantage: IntervalResponse,
): DepositExpectationResponse['verdict'] {
	if (advantage.low > 0) return 'ADVANTAGE'
	if (advantage.mid <= 0) return 'NO_ADVANTAGE'
	return 'UNCERTAIN'
}

/** Ожидаемое сравнение: интервал оценки портфеля за горизонт против дохода депозита. */
export function depositExpectation(
	portfolioReturn: IntervalResponse,
	horizonMonths: number,
): DepositExpectationResponse {
	const deposit = depositReturnPct(horizonMonths)
	const advantage = {
		low: round(portfolioReturn.low - deposit, 2),
		mid: round(portfolioReturn.mid - deposit, 2),
		high: round(portfolioReturn.high - deposit, 2),
	}
	return {
		horizon_months: horizonMonths,
		deposit_return_pct: deposit,
		portfolio_return_pct: portfolioReturn,
		advantage_pp: advantage,
		verdict: verdictOf(advantage),
		rate: depositRate(),
	}
}

/** Наблюдаемое сравнение по фактическому ряду стоимости портфеля. */
export function depositObserved(
	points: { date: string; value: number }[],
): DepositObservedResponse | null {
	const first = points[0]
	const last = points[points.length - 1]
	if (!first || !last || points.length < 2) return null
	const start = first.value
	const series = points.map((point) => {
		const months = fullMonthsBetween(first.date, point.date)
		return {
			date: point.date,
			portfolio_kzt: round(point.value, 2),
			deposit_kzt: round(start * (1 + monthlyRate()) ** months, 2),
		}
	})
	const end = series[series.length - 1] as (typeof series)[number]
	const months = fullMonthsBetween(first.date, last.date)
	const portfolioReturn = round((last.value / start - 1) * 100, 2)
	const depositReturn = depositReturnPct(months)
	return {
		from: first.date,
		to: last.date,
		months,
		start_value_kzt: kzt(start),
		portfolio_value_kzt: kzt(last.value),
		deposit_value_kzt: kzt(end.deposit_kzt),
		portfolio_return_pct: portfolioReturn,
		deposit_return_pct: depositReturn,
		difference_kzt: kzt(last.value - end.deposit_kzt),
		difference_pp: round(portfolioReturn - depositReturn, 2),
		series,
	}
}

export function depositComparison(input: {
	portfolioId: string
	period: DepositComparisonResponse['period']
	points: { date: string; value: number }[]
	expectation: DepositExpectationResponse | null
}): DepositComparisonResponse {
	return {
		portfolio_id: input.portfolioId,
		period: input.period,
		rate: depositRate(),
		observed: depositObserved(input.points),
		expected: input.expectation,
		risk_note:
			'Депозит в тенге даёт заранее известный доход и защищён системой гарантирования в пределах лимита. Стоимость портфеля колеблется, может уйти ниже вложенной суммы и зависит от курса доллара. Продажа активов занимает время, досрочное снятие депозита может уменьшить начисленный доход.',
		is_test: true,
	}
}

