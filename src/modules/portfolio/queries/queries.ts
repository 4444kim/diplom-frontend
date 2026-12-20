import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { HoldingsRequest, ScenarioRequest } from '@/shared/api/contract'
import type {
	AttributionPeriod,
	PortfolioStatusFilter,
	ValuationPeriod,
} from '../lib/periods'
import {
	attributionQuery,
	depositQuery,
	importQuery,
	observationQuery,
	optimizationQuery,
	portfolioQuery,
	portfoliosQuery,
	riskQuery,
	scenarioQuery,
	holdingsQuery,
	valuationsQuery,
	versionQuery,
	versionsQuery,
} from './keys'

export const usePortfolios = (status?: PortfolioStatusFilter) =>
	useQuery(portfoliosQuery(status))

export const usePortfolio = (id: string) => useQuery(portfolioQuery(id))

export const useValuations = (id: string, period: ValuationPeriod) =>
	useQuery({
		...valuationsQuery(id, period),
		placeholderData: keepPreviousData,
	})

export const useAttribution = (id: string, period: AttributionPeriod) =>
	useQuery({
		...attributionQuery(id, period),
		placeholderData: keepPreviousData,
	})

export const usePortfolioRisk = (id: string) => useQuery(riskQuery(id))

export const useDepositComparison = (id: string, period: ValuationPeriod) =>
	useQuery({
		...depositQuery(id, period),
		placeholderData: keepPreviousData,
	})

export const useVersions = (id: string) => useQuery(versionsQuery(id))

export const useVersion = (versionId: string | null) =>
	useQuery({ ...versionQuery(versionId ?? ''), enabled: Boolean(versionId) })

export const useObservation = (id: string) => useQuery(observationQuery(id))

export const useOptimization = (runId: string) =>
	useQuery(optimizationQuery(runId))

export const useImport = (id: string) => useQuery(importQuery(id))

/** Оценка сценария. Запрос — чтение: сохранённый портфель не меняется. */
export const useScenarioImpact = (
	id: string,
	request: ScenarioRequest | null,
) =>
	useQuery({
		...scenarioQuery(
			id,
			request ?? { base_version_id: '', positions: [], cash_kzt: '0' },
		),
		enabled: request !== null,
		placeholderData: keepPreviousData,
	})

/** Оценка существующих активов до сохранения. */
export const useHoldingsAssessment = (request: HoldingsRequest | null) =>
	useQuery({
		...holdingsQuery(request ?? { positions: [], cash_kzt: '0' }),
		enabled: request !== null,
		placeholderData: keepPreviousData,
	})
