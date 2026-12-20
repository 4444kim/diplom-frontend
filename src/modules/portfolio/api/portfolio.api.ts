import type {
	AttributionResponse,
	ConfirmImportRequest,
	CreateImportRequest,
	CreateOptimizationRequest,
	DepositComparisonResponse,
	ImportResponse,
	ObservationResponse,
	OptimizationResponse,
	PortfolioResponse,
	PortfolioSummaryResponse,
	RiskResponse,
	SavePortfolioRequest,
	SaveScenarioRequest,
	HoldingsAssessmentResponse,
	HoldingsRequest,
	SaveHoldingsRequest,
	ScenarioImpactResponse,
	ScenarioRequest,
	StartObservationRequest,
	UpdateImportRowRequest,
	ValuationSeriesResponse,
	VersionResponse,
	VersionSummaryResponse,
} from '@/shared/api/contract'
import { http } from '@/shared/api/http'
import type {
	AttributionPeriod,
	PortfolioStatusFilter,
	ValuationPeriod,
} from '../lib/periods'

const base = (id: string) => `/portfolios/${id}`

export const portfolioApi = {
	list: (status: PortfolioStatusFilter, signal?: AbortSignal) =>
		http.data<PortfolioSummaryResponse[]>('/portfolios', {
			signal,
			query: { status },
		}),
	get: (id: string, signal?: AbortSignal) =>
		http.data<PortfolioResponse>(base(id), { signal }),
	save: (body: SavePortfolioRequest, idempotencyKey: string) =>
		http.data<PortfolioResponse>('/portfolios', {
			method: 'POST',
			body,
			idempotencyKey,
		}),
	rename: (id: string, name: string) =>
		http.data<PortfolioResponse>(base(id), { method: 'PATCH', body: { name } }),
	archive: (id: string) =>
		http.data<PortfolioResponse>(`${base(id)}/archive`, { method: 'POST' }),
	valuations: (id: string, period: ValuationPeriod, signal?: AbortSignal) =>
		http.data<ValuationSeriesResponse>(`${base(id)}/valuations`, {
			signal,
			query: { period },
		}),
	attribution: (id: string, period: AttributionPeriod, signal?: AbortSignal) =>
		http.data<AttributionResponse>(`${base(id)}/attribution`, {
			signal,
			query: { period },
		}),
	risk: (id: string, signal?: AbortSignal) =>
		http.data<RiskResponse>(`${base(id)}/risk`, { signal }),
	evaluateHoldings: (body: HoldingsRequest, signal?: AbortSignal) =>
		http.data<HoldingsAssessmentResponse>('/holdings/evaluate', {
			method: 'POST',
			body,
			signal,
		}),
	saveHoldings: (body: SaveHoldingsRequest, idempotencyKey: string) =>
		http.data<PortfolioResponse>('/holdings', {
			method: 'POST',
			body,
			idempotencyKey,
		}),
	evaluateScenario: (id: string, body: ScenarioRequest, signal?: AbortSignal) =>
		http.data<ScenarioImpactResponse>(`${base(id)}/scenarios/evaluate`, {
			method: 'POST',
			body,
			signal,
		}),
	saveScenario: (
		id: string,
		body: SaveScenarioRequest,
		idempotencyKey: string,
	) =>
		http.data<VersionResponse>(`${base(id)}/versions`, {
			method: 'POST',
			body,
			idempotencyKey,
		}),
	depositComparison: (
		id: string,
		period: ValuationPeriod,
		signal?: AbortSignal,
	) =>
		http.data<DepositComparisonResponse>(`${base(id)}/deposit-comparison`, {
			signal,
			query: { period },
		}),
	versions: (id: string, signal?: AbortSignal) =>
		http.data<VersionSummaryResponse[]>(`${base(id)}/versions`, { signal }),
	version: (versionId: string, signal?: AbortSignal) =>
		http.data<VersionResponse>(`/portfolio-versions/${versionId}`, { signal }),
	observation: (id: string, signal?: AbortSignal) =>
		http.data<ObservationResponse>(`${base(id)}/observation`, { signal }),
	startObservation: (
		id: string,
		body: StartObservationRequest,
		idempotencyKey: string,
	) =>
		http.data<ObservationResponse>(`${base(id)}/observation/start`, {
			method: 'POST',
			body,
			idempotencyKey,
		}),
	completeObservation: (id: string, idempotencyKey: string) =>
		http.data<ObservationResponse>(`${base(id)}/observation/complete`, {
			method: 'POST',
			idempotencyKey,
		}),
	optimize: (
		id: string,
		body: CreateOptimizationRequest,
		idempotencyKey: string,
	) =>
		http.data<OptimizationResponse>(`${base(id)}/optimizations`, {
			method: 'POST',
			body,
			idempotencyKey,
		}),
	optimization: (runId: string, signal?: AbortSignal) =>
		http.data<OptimizationResponse>(`/optimizations/${runId}`, { signal }),
	saveOptimization: (runId: string, idempotencyKey: string) =>
		http.data<VersionSummaryResponse>(`/optimizations/${runId}/save`, {
			method: 'POST',
			idempotencyKey,
		}),
	createImport: (body: CreateImportRequest) =>
		http.data<ImportResponse>('/imports', { method: 'POST', body }),
	import: (id: string, signal?: AbortSignal) =>
		http.data<ImportResponse>(`/imports/${id}`, { signal }),
	updateImportRow: (rowId: string, body: UpdateImportRowRequest) =>
		http.data<ImportResponse>(`/import-rows/${rowId}`, {
			method: 'PATCH',
			body,
		}),
	deleteImportRow: (rowId: string) =>
		http.data<ImportResponse>(`/import-rows/${rowId}`, { method: 'DELETE' }),
	confirmImport: (
		id: string,
		body: ConfirmImportRequest,
		idempotencyKey: string,
	) =>
		http.data<ImportResponse>(`/imports/${id}/confirm`, {
			method: 'POST',
			body,
			idempotencyKey,
		}),
}
