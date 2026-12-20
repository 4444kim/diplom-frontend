import type {
	CreateOptimizationRequest,
	MetricsResponse,
	WeightChangeResponse,
} from '@/shared/api/contract'
import type { MockInstrument } from '../data/instruments'
import { kzt, round, sum } from '../lib/money'
import { holdingsFromWeights } from './analysis'
import { metrics, normalize } from './metrics'

type Objective = CreateOptimizationRequest['objective']

export interface OptimizationInput {
	objective: Objective
	maxWeightPct: number
	maxLossPct: number
	horizonMonths: number
	baseValueKzt: number
	current: { ticker: string; name: string; weight: number }[]
}

export interface OptimizationOutcome {
	status: 'READY' | 'INFEASIBLE'
	reasonCode: string | null
	changes: WeightChangeResponse[]
	metricsBefore: MetricsResponse | null
	metricsAfter: MetricsResponse | null
	turnoverPct: number | null
	turnoverKzt: string | null
}

const scoreByObjective: Record<
	Objective,
	(instrument: MockInstrument) => number
> = {
	MIN_RISK: (instrument) => 1 / instrument.volatility ** 2,
	BALANCED: (instrument) => 1 / instrument.volatility,
	MAX_RETURN: (instrument) => instrument.drift / instrument.volatility ** 2,
}

function capWeights(weights: number[], cap: number) {
	let result = [...weights]
	for (let pass = 0; pass < 10; pass += 1) {
		const excess = sum(result.map((weight) => Math.max(weight - cap, 0)))
		if (excess < 1e-6) break
		const free = result.filter((weight) => weight < cap)
		const freeTotal = sum(free)
		result = result.map((weight) =>
			weight >= cap
				? cap
				: weight + (freeTotal ? (weight / freeTotal) * excess : 0),
		)
	}
	return result
}

export function optimise(input: OptimizationInput): OptimizationOutcome {
	const cap = input.maxWeightPct / 100
	const empty = {
		changes: [],
		metricsAfter: null,
		turnoverPct: null,
		turnoverKzt: null,
	}
	const holdings = holdingsFromWeights(input.current)
	const before = metrics(holdings, input.horizonMonths)
	if (cap * holdings.length < 1)
		return {
			status: 'INFEASIBLE',
			reasonCode: 'MAX_WEIGHT_TOO_LOW',
			metricsBefore: before,
			...empty,
		}

	const scores = holdings.map((holding) =>
		scoreByObjective[input.objective](holding.instrument),
	)
	const total = sum(scores)
	const proposed = capWeights(
		scores.map((score) => score / total),
		cap,
	)
	const normalized = normalize(
		holdings.map((holding, index) => ({
			ticker: holding.instrument.ticker,
			weight: proposed[index] ?? 0,
		})),
	)
	const after = metrics(holdingsFromWeights(normalized), input.horizonMonths)
	if (after.cvar_95_pct > input.maxLossPct && input.objective !== 'MIN_RISK')
		return {
			status: 'INFEASIBLE',
			reasonCode: 'RISK_LIMIT_EXCEEDED',
			metricsBefore: before,
			...empty,
		}

	const changes = input.current.map((item) => {
		const next =
			normalized.find((entry) => entry.ticker === item.ticker)?.weight ?? 0
		const change = round(next - item.weight, 4)
		return {
			ticker: item.ticker,
			name: item.name,
			current_weight: item.weight,
			proposed_weight: next,
			change,
			change_kzt: kzt(change * input.baseValueKzt),
		}
	})
	const turnover = sum(changes.map((change) => Math.abs(change.change))) / 2
	return {
		status: 'READY',
		reasonCode: null,
		changes,
		metricsBefore: before,
		metricsAfter: after,
		turnoverPct: round(turnover * 100, 2),
		turnoverKzt: kzt(turnover * input.baseValueKzt),
	}
}
