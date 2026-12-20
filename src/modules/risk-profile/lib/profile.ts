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
	}
}

export function riskDefaults(profile?: ProfileResponse | null): RiskStepValues {
	return {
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
	}
}
