import type {
	AlertResponse,
	CreateProfileRequest,
	NotificationSettingResponse,
} from '@/shared/api/contract'
import { fxOn } from '../data/market'
import type {
	AlertRecord,
	MockDb,
	PortfolioRecord,
	ProfileRecord,
	RunRecord,
} from '../db/types'
import { kzt } from '../lib/money'
import { uuid } from '../lib/random'
import { analyse } from './analysis'
import { createVersion } from './portfolio'

export const MODEL_VERSION = 'dss-ml-0.4.2'
const RUN_DURATION_MS = 4500

export const defaultSettings = (): NotificationSettingResponse[] => [
	{ category: 'ANALYSIS', enabled: true },
	{ category: 'PORTFOLIO', enabled: true },
	{ category: 'DATA', enabled: false },
]

export function buildProfile(
	userId: string,
	version: number,
	input: CreateProfileRequest,
	createdAt: string,
): ProfileRecord {
	return {
		id: uuid(),
		user_id: userId,
		version,
		capital_kzt: kzt(input.capital_kzt),
		reserve_kzt: kzt(input.reserve_kzt),
		investable_kzt: kzt(input.capital_kzt - input.reserve_kzt),
		horizon_months: input.horizon_months,
		max_loss_pct: input.max_loss_pct,
		target_annual_pct: input.target_annual_pct ?? null,
		instrument_types: input.instrument_types,
		goal: input.goal ?? null,
		loss_capacity: input.loss_capacity ?? null,
		risk_willingness: input.risk_willingness ?? null,
		created_at: createdAt,
	}
}

interface RunInput {
	profile: ProfileRecord
	asOf: string
	createdAt: string
	includeTickers?: string[]
	sourcePortfolioId?: string | null
	durationMs?: number
}

export function buildRun(input: RunInput): RunRecord {
	const { profile } = input
	const usdKzt = fxOn(input.asOf)
	const includeTickers = input.includeTickers ?? []
	const outcome = analyse({
		capitalKzt: Number(profile.investable_kzt),
		horizonMonths: profile.horizon_months,
		maxLossPct: profile.max_loss_pct,
		targetAnnualPct: profile.target_annual_pct,
		instrumentTypes: profile.instrument_types,
		includeTickers,
		asOf: input.asOf,
		usdKzt,
	})
	const created = Date.parse(input.createdAt)
	const finishesAt = new Date(
		created + (input.durationMs ?? RUN_DURATION_MS),
	).toISOString()
	return {
		id: uuid(),
		user_id: profile.user_id,
		final_status: outcome.status,
		cancelled: false,
		finishes_at: finishesAt,
		reason_code: outcome.reasonCode,
		field_path:
			outcome.reasonCode === 'RISK_LIMIT_TOO_LOW' ? 'max_loss_pct' : null,
		as_of: input.asOf,
		params: {
			profile_id: profile.id,
			profile_version: profile.version,
			capital_kzt: profile.investable_kzt,
			horizon_months: profile.horizon_months,
			max_loss_pct: profile.max_loss_pct,
			target_annual_pct: profile.target_annual_pct,
			instrument_types: profile.instrument_types,
			include_tickers: includeTickers,
		},
		result: outcome.result,
		missing_tickers: outcome.missingTickers,
		diagnosis: outcome.diagnosis,
		model_version: MODEL_VERSION,
		data_version: input.asOf,
		is_test: true,
		source_portfolio_id: input.sourcePortfolioId ?? null,
		created_at: input.createdAt,
		started_at: new Date(created + 1200).toISOString(),
		finished_at: finishesAt,
	}
}

interface PortfolioInput {
	run: RunRecord
	name: string
	createdAt: string
	pricedOn: string
}

export function buildPortfolio(db: MockDb, input: PortfolioInput) {
	const portfolio: PortfolioRecord = {
		id: uuid(),
		user_id: input.run.user_id,
		name: input.name,
		status: 'ACTIVE',
		created_at: input.createdAt,
		archived_at: null,
		origin_analysis_run_id: input.run.id,
		observation: {
			status: 'NOT_STARTED',
			started_on: null,
			horizon_months: null,
			completed_on: null,
			start_value_kzt: null,
			end_value_kzt: null,
		},
	}
	const version = createVersion({
		portfolioId: portfolio.id,
		version: 1,
		source: 'ANALYSIS',
		capitalKzt: Number(input.run.params.capital_kzt),
		pricedOn: input.pricedOn,
		weights: (input.run.result?.allocation ?? []).map((item) => ({
			ticker: item.ticker,
			weight: item.weight,
		})),
		horizonMonths: input.run.params.horizon_months,
		analysisRunId: input.run.id,
		createdAt: input.createdAt,
	})
	db.portfolios.push(portfolio)
	db.versions.push(version)
	return { portfolio, version }
}

interface AlertInput {
	userId: string
	category: AlertResponse['category']
	kind: string
	title: string
	target?: AlertResponse['target']
	reasonCode?: string | null
	createdAt: string
	read?: boolean
}

export function pushAlert(db: MockDb, input: AlertInput) {
	const enabled =
		db.settings[input.userId]?.find(
			(setting) => setting.category === input.category,
		)?.enabled ?? true
	if (!enabled) return
	const alert: AlertRecord = {
		id: uuid(),
		user_id: input.userId,
		category: input.category,
		kind: input.kind,
		title: input.title,
		target: input.target ?? null,
		reason_code: input.reasonCode ?? null,
		created_at: input.createdAt,
		read_at: input.read ? input.createdAt : null,
	}
	db.alerts.push(alert)
}
