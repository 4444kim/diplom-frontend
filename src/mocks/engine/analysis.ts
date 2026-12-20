import type {
	RunDiagnosisResponse,
	RunOptionResponse,
	AlternativeResponse,
	ExplanationResponse,
	RunResponse,
	RunResultResponse,
	StressResponse,
} from '@/shared/api/contract'
import {
	findInstrument,
	instruments,
	type AssetRole,
	type MockInstrument,
} from '../data/instruments'
import { hasEnoughHistory, priceOn } from '../data/market'
import { kzt, round, usd } from '../lib/money'
import { depositExpectation, depositReturnPct } from './deposit'
import { metrics, normalize, riskContributions, type Holding } from './metrics'

export interface AnalysisInput {
	capitalKzt: number
	horizonMonths: number
	maxLossPct: number
	targetAnnualPct: number | null
	instrumentTypes: ('STOCK' | 'ETF')[]
	includeTickers: string[]
	asOf: string
	usdKzt: number
}

export interface AnalysisOutcome {
	status: Extract<
		RunResponse['status'],
		'READY' | 'INFEASIBLE' | 'INSUFFICIENT_DATA'
	>
	reasonCode: string | null
	missingTickers: string[]
	result: RunResultResponse | null
	diagnosis: RunDiagnosisResponse | null
}

const MAX_TARGET_PCT = 25
const MIN_EQUITY_SHARE = 0.1
const INCLUDED_WEIGHT = 0.08

const rationaleByRole: Record<AssetRole, string> = {
	defensive: 'Снижает колебания портфеля и смягчает просадки.',
	core: 'Широкая диверсификация по рынку при умеренном риске.',
	growth: 'Добавляет потенциал роста, но повышает волатильность.',
	income: 'Дивиденды или защитный актив, слабо связанный с акциями.',
}

function universe(types: AnalysisInput['instrumentTypes']) {
	return instruments.filter(
		(instrument) =>
			types.includes(instrument.type) && hasEnoughHistory(instrument),
	)
}

function pick(pool: MockInstrument[], roles: AssetRole[], count: number) {
	return pool
		.filter((instrument) => roles.includes(instrument.role))
		.sort(
			(left, right) =>
				right.drift / right.volatility - left.drift / left.volatility,
		)
		.slice(0, count)
}

function bucket(items: MockInstrument[], share: number): Holding[] {
	const inverse = items.map((instrument) => 1 / instrument.volatility)
	const total = inverse.reduce((sum, value) => sum + value, 0)
	return items.map((instrument, index) => ({
		instrument,
		weight: total ? (share * (inverse[index] ?? 0)) / total : 0,
	}))
}

function buildHoldings(
	pool: MockInstrument[],
	equityShare: number,
	included: MockInstrument[],
) {
	const defensive = pick(pool, ['defensive'], 2)
	const core = pick(pool, ['core', 'income'], 3)
	const growth = pick(pool, ['growth'], 2)
	const defensiveShare = defensive.length ? 1 - equityShare : 0
	const equity = defensive.length ? equityShare : 1
	const base = [
		...bucket(defensive, defensiveShare),
		...bucket(core, equity * 0.6),
		...bucket(growth, equity * 0.4),
	].filter((holding) => holding.weight > 0)
	const extra = included.filter(
		(instrument) =>
			!base.some((holding) => holding.instrument.ticker === instrument.ticker),
	)
	const reserved = Math.min(extra.length * INCLUDED_WEIGHT, 0.4)
	const scaled = base.map((holding) => ({
		...holding,
		weight: holding.weight * (1 - reserved),
	}))
	const forced = extra.map((instrument) => ({
		instrument,
		weight: reserved / extra.length,
	}))
	return normalize([...scaled, ...forced]).sort(
		(left, right) => right.weight - left.weight,
	)
}

function stress(holdings: Holding[]): StressResponse[] {
	const share = (roles: AssetRole[]) =>
		holdings
			.filter((holding) => roles.includes(holding.instrument.role))
			.reduce((total, holding) => total + holding.weight, 0)
	const equity = share(['core', 'growth', 'income'])
	const growth = share(['growth'])
	const defensive = share(['defensive'])
	return [
		{
			scenario: 'Резкий спад рынка',
			description: 'Падение рынка акций США, сопоставимое с весной 2020 года.',
			loss_pct: round(equity * 33 + defensive * 4, 2),
		},
		{
			scenario: 'Рост процентных ставок',
			description:
				'Одновременное снижение акций роста и облигаций, как в 2022 году.',
			loss_pct: round(growth * 30 + (equity - growth) * 16 + defensive * 13, 2),
		},
		{
			scenario: 'Укрепление тенге на 10%',
			description:
				'Стоимость активов в долларах не меняется, оценка в ₸ снижается.',
			loss_pct: 9.09,
		},
	]
}

function explanation(
	input: AnalysisInput,
	holdings: Holding[],
	equityShare: number,
): ExplanationResponse {
	const defensive = holdings
		.filter((holding) => holding.instrument.role === 'defensive')
		.reduce((total, holding) => total + holding.weight, 0)
	return {
		summary: `Портфель подобран так, чтобы оценочная потеря в неблагоприятном сценарии не превышала ${input.maxLossPct}% за ${input.horizonMonths} мес. Защитные активы занимают ${Math.round(defensive * 100)}%, остальное — акции и ETF с потенциалом роста.`,
		factors: [
			{
				name: 'max_loss',
				label: 'Допустимая потеря',
				impact: round(-0.45 + equityShare * 0.2, 2),
			},
			{
				name: 'horizon',
				label: 'Срок инвестирования',
				impact: round(Math.min(input.horizonMonths / 60, 0.4), 2),
			},
			{ name: 'momentum', label: 'Динамика цен за год', impact: 0.18 },
			{
				name: 'volatility',
				label: 'Историческая волатильность',
				impact: -0.27,
			},
			{
				name: 'diversification',
				label: 'Диверсификация по секторам',
				impact: 0.14,
			},
		],
		assumptions: [
			'Расчёт по дневным ценам закрытия за последние три года.',
			`Курс USD/KZT на дату расчёта — ${input.usdKzt.toFixed(2)} ₸.`,
			'Комиссии и налоги не учитываются.',
			'Портфель не ребалансируется до конца срока.',
			'Прошлая доходность не гарантирует будущую.',
		],
	}
}

function alternatives(
	pool: MockInstrument[],
	equityShare: number,
	input: AnalysisInput,
	included: MockInstrument[],
): AlternativeResponse[] {
	return [
		{
			code: 'MIN_RISK',
			label: 'Осторожный',
			share: Math.max(equityShare - 0.2, MIN_EQUITY_SHARE),
		},
		{
			code: 'MAX_RETURN',
			label: 'С упором на рост',
			share: Math.min(equityShare + 0.15, 0.95),
		},
	]
		.filter((variant) => variant.share !== equityShare)
		.map((variant) => {
			const holdings = buildHoldings(pool, variant.share, included)
			return {
				code: variant.code,
				label: variant.label,
				allocation: holdings.map((holding) => ({
					ticker: holding.instrument.ticker,
					weight: holding.weight,
				})),
				metrics: metrics(holdings, input.horizonMonths),
			}
		})
}

function diagnose(
	input: AnalysisInput,
	found: {
		minLoss: number | null
		maxReturn: number | null
		options: RunOptionResponse[]
	},
): RunDiagnosisResponse {
	return {
		max_loss_pct: input.maxLossPct,
		min_achievable_loss_pct: found.minLoss,
		target_annual_pct: input.targetAnnualPct,
		max_achievable_annual_pct: found.maxReturn,
		deposit_return_pct: depositReturnPct(input.horizonMonths),
		horizon_months: input.horizonMonths,
		options: found.options,
	}
}

export function analyse(input: AnalysisInput): AnalysisOutcome {
	const requested = input.includeTickers.map((ticker) => ticker.toUpperCase())
	const missing = requested.filter((ticker) => {
		const instrument = findInstrument(ticker)
		return !instrument || !hasEnoughHistory(instrument)
	})
	if (missing.length)
		return {
			status: 'INSUFFICIENT_DATA',
			reasonCode: 'INSUFFICIENT_HISTORY',
			missingTickers: missing,
			result: null,
			diagnosis: diagnose(input, {
				minLoss: null,
				maxReturn: null,
				options: [
					{
						kind: 'DROP_TICKERS',
						title: `Убрать ${missing.join(', ')} из анализа`,
						text: 'Остальные активы оцениваются как обычно. Эти тикеры можно будет добавить, когда накопится год истории цен.',
						field_path: 'include_tickers',
						suggested_value: null,
						raises_risk: false,
					},
				],
			}),
		}
	if (input.targetAnnualPct !== null && input.targetAnnualPct > MAX_TARGET_PCT)
		return {
			status: 'INFEASIBLE',
			reasonCode: 'TARGET_UNREACHABLE',
			missingTickers: [],
			result: null,
			diagnosis: diagnose(input, {
				minLoss: null,
				maxReturn: MAX_TARGET_PCT,
				options: [
					{
						kind: 'LOWER_TARGET',
						title: `Снизить ориентир до ${MAX_TARGET_PCT} % годовых или убрать его`,
						text: 'Выше этого модель не находит распределений без нарушения вашего лимита потерь. Лимит при этом не меняется.',
						field_path: 'target_annual_pct',
						suggested_value: MAX_TARGET_PCT,
						raises_risk: false,
					},
				],
			}),
		}

	const pool = universe(input.instrumentTypes)
	const included = requested
		.map((ticker) => findInstrument(ticker))
		.filter((instrument): instrument is MockInstrument => Boolean(instrument))
	const horizonFactor = input.horizonMonths < 12 ? 0.75 : 1
	let equityShare =
		Math.min(Math.max((input.maxLossPct - 2) / 20, 0.15), 0.9) * horizonFactor
	let holdings = buildHoldings(pool, equityShare, included)
	let snapshot = metrics(holdings, input.horizonMonths)
	while (
		snapshot.cvar_95_pct > input.maxLossPct &&
		equityShare > MIN_EQUITY_SHARE
	) {
		equityShare = round(Math.max(equityShare - 0.05, MIN_EQUITY_SHARE), 2)
		holdings = buildHoldings(pool, equityShare, included)
		snapshot = metrics(holdings, input.horizonMonths)
	}
	if (snapshot.cvar_95_pct > input.maxLossPct) {
		const minLoss = round(snapshot.cvar_95_pct, 1)
		const needed = Math.ceil(minLoss)
		const longer = Math.min(Math.max(input.horizonMonths * 2, 12), 120)
		const longerLoss = metrics(holdings, longer).cvar_95_pct
		const options: RunOptionResponse[] = [
			{
				kind: 'RAISE_LIMIT',
				title: `Допустить потерю до ${needed} %`,
				text: `Самый осторожный набор может временно потерять ${minLoss.toLocaleString('ru-RU')} % при вашем лимите ${input.maxLossPct} %. Это больший риск: решите, готовы ли вы к нему.`,
				field_path: 'max_loss_pct',
				suggested_value: needed,
				raises_risk: true,
			},
		]
		if (longer > input.horizonMonths && longerLoss <= input.maxLossPct)
			options.push({
				kind: 'LONGER_HORIZON',
				title: `Увеличить срок до ${longer} мес.`,
				text: 'На длинном сроке временные просадки успевают восстановиться, и тот же набор укладывается в ваш лимит.',
				field_path: 'horizon_months',
				suggested_value: longer,
				raises_risk: false,
			})
		options.push({
			kind: 'KEEP_DEPOSIT',
			title: 'Оставить деньги на депозите',
			text: 'При таком лимите потерь депозит — честная альтернатива: доход фиксирован и не зависит от рынка.',
			field_path: null,
			suggested_value: null,
			raises_risk: false,
		})
		return {
			status: 'INFEASIBLE',
			reasonCode: 'RISK_LIMIT_TOO_LOW',
			missingTickers: [],
			result: null,
			diagnosis: diagnose(input, { minLoss, maxReturn: null, options }),
		}
	}

	const contributions = riskContributions(holdings)
	return {
		status: 'READY',
		reasonCode: null,
		missingTickers: [],
		diagnosis: null,
		result: {
			allocation: holdings.map((holding, index) => ({
				ticker: holding.instrument.ticker,
				name: holding.instrument.name,
				type: holding.instrument.type,
				sector: holding.instrument.sector,
				weight: holding.weight,
				amount_kzt: kzt(input.capitalKzt * holding.weight),
				price_usd: usd(priceOn(holding.instrument.ticker, input.asOf)),
				expected_return_pct: round(holding.instrument.drift * 100, 2),
				volatility_pct: round(holding.instrument.volatility * 100, 2),
				risk_contribution_pct: contributions[index] ?? 0,
				rationale: rationaleByRole[holding.instrument.role],
			})),
			metrics: snapshot,
			stress: stress(holdings),
			explanation: explanation(input, holdings, equityShare),
			alternatives: alternatives(pool, equityShare, input, included),
			usd_kzt: input.usdKzt.toFixed(4),
			deposit: snapshot.expected_return_pct
				? depositExpectation(snapshot.expected_return_pct, input.horizonMonths)
				: null,
		},
	}
}

export function holdingsFromWeights(
	weights: { ticker: string; weight: number }[],
) {
	return weights
		.map((item) => ({
			instrument: findInstrument(item.ticker),
			weight: item.weight,
		}))
		.filter((item): item is Holding => Boolean(item.instrument))
}
