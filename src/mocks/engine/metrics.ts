import type { MetricsResponse } from '@/shared/api/contract'
import type { MockInstrument } from '../data/instruments'
import { round } from '../lib/money'

export interface Holding {
	instrument: MockInstrument
	weight: number
}

const Z_95 = 1.645
const TAIL_95 = 2.063
const Z_80 = 1.2816

function correlation(left: MockInstrument, right: MockInstrument) {
	if (left.ticker === right.ticker) return 1
	const leftDefensive = left.role === 'defensive'
	const rightDefensive = right.role === 'defensive'
	if (leftDefensive && rightDefensive) return 0.55
	if (leftDefensive || rightDefensive) return 0.15
	return left.sector === right.sector ? 0.85 : 0.7
}

function covariance(left: MockInstrument, right: MockInstrument) {
	return correlation(left, right) * left.volatility * right.volatility
}

export function portfolioDrift(holdings: Holding[]) {
	return holdings.reduce(
		(total, holding) => total + holding.weight * holding.instrument.drift,
		0,
	)
}

export function portfolioVolatility(holdings: Holding[]) {
	let variance = 0
	for (const left of holdings)
		for (const right of holdings)
			variance +=
				left.weight *
				right.weight *
				covariance(left.instrument, right.instrument)
	return Math.sqrt(Math.max(variance, 0))
}

export function riskContributions(holdings: Holding[]) {
	const volatility = portfolioVolatility(holdings)
	if (volatility === 0) return holdings.map(() => 0)
	return holdings.map((holding) => {
		const marginal = holdings.reduce(
			(total, other) =>
				total + other.weight * covariance(holding.instrument, other.instrument),
			0,
		)
		return round(((holding.weight * marginal) / volatility ** 2) * 100, 2)
	})
}

export function metrics(
	holdings: Holding[],
	horizonMonths: number,
): MetricsResponse {
	const years = horizonMonths / 12
	const drift = portfolioDrift(holdings) * years
	const spread = portfolioVolatility(holdings) * Math.sqrt(years)
	const annualVolatility = portfolioVolatility(holdings)
	return {
		expected_return_pct: {
			low: round((drift - Z_80 * spread) * 100, 2),
			mid: round(drift * 100, 2),
			high: round((drift + Z_80 * spread) * 100, 2),
		},
		volatility_pct: round(annualVolatility * 100, 2),
		var_95_pct: round(Math.max((Z_95 * spread - drift) * 100, 0.3), 2),
		cvar_95_pct: round(Math.max((TAIL_95 * spread - drift) * 100, 0.4), 2),
		max_drawdown_pct: round(
			Math.min(annualVolatility * 2.2 * Math.min(Math.sqrt(years), 1.6), 0.9) *
				100,
			2,
		),
	}
}

export function normalize<T extends { weight: number }>(items: T[]) {
	const total = items.reduce((sum, item) => sum + item.weight, 0)
	if (total === 0) return items
	const scaled = items.map((item) => ({
		...item,
		weight: round(item.weight / total, 4),
	}))
	const drift = round(1 - scaled.reduce((sum, item) => sum + item.weight, 0), 4)
	const largest = scaled.reduce(
		(best, item, index) =>
			item.weight > (scaled[best]?.weight ?? 0) ? index : best,
		0,
	)
	const target = scaled[largest]
	if (target) target.weight = round(target.weight + drift, 4)
	return scaled
}

export function hhi(weights: number[]) {
	return round(
		weights.reduce((total, weight) => total + weight * weight, 0),
		4,
	)
}
