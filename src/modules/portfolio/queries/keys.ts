import { queryOptions } from '@tanstack/react-query'
import type { HoldingsRequest, ScenarioRequest } from '@/shared/api/contract'
import { portfolioApi } from '../api/portfolio.api'
import type {
	AttributionPeriod,
	PortfolioStatusFilter,
	ValuationPeriod,
} from '../lib/periods'

const POLL_INTERVAL_MS = 1500

export const portfolioKeys = {
	all: ['portfolios'] as const,
	lists: () => [...portfolioKeys.all, 'list'] as const,
	list: (status: PortfolioStatusFilter) =>
		[...portfolioKeys.lists(), status] as const,
	detail: (id: string) => [...portfolioKeys.all, 'detail', id] as const,
	valuations: (id: string, period: ValuationPeriod) =>
		[...portfolioKeys.detail(id), 'valuations', period] as const,
	attribution: (id: string, period: AttributionPeriod) =>
		[...portfolioKeys.detail(id), 'attribution', period] as const,
	risk: (id: string) => [...portfolioKeys.detail(id), 'risk'] as const,
	deposit: (id: string, period: ValuationPeriod) =>
		[...portfolioKeys.detail(id), 'deposit', period] as const,
	versions: (id: string) => [...portfolioKeys.detail(id), 'versions'] as const,
	version: (versionId: string) =>
		[...portfolioKeys.all, 'version', versionId] as const,
	observation: (id: string) =>
		[...portfolioKeys.detail(id), 'observation'] as const,
	optimization: (runId: string) =>
		[...portfolioKeys.all, 'optimization', runId] as const,
	import: (id: string) => [...portfolioKeys.all, 'import', id] as const,
	holdings: (request: HoldingsRequest) =>
		[...portfolioKeys.all, 'holdings', request] as const,
	scenario: (id: string, request: ScenarioRequest) =>
		[...portfolioKeys.detail(id), 'scenario', request] as const,
}

export const portfoliosQuery = (status: PortfolioStatusFilter = 'ACTIVE') =>
	queryOptions({
		queryKey: portfolioKeys.list(status),
		queryFn: ({ signal }) => portfolioApi.list(status, signal),
	})

export const portfolioQuery = (id: string) =>
	queryOptions({
		queryKey: portfolioKeys.detail(id),
		queryFn: ({ signal }) => portfolioApi.get(id, signal),
	})

export const valuationsQuery = (id: string, period: ValuationPeriod) =>
	queryOptions({
		queryKey: portfolioKeys.valuations(id, period),
		queryFn: ({ signal }) => portfolioApi.valuations(id, period, signal),
	})

export const attributionQuery = (id: string, period: AttributionPeriod) =>
	queryOptions({
		queryKey: portfolioKeys.attribution(id, period),
		queryFn: ({ signal }) => portfolioApi.attribution(id, period, signal),
	})

export const depositQuery = (id: string, period: ValuationPeriod) =>
	queryOptions({
		queryKey: portfolioKeys.deposit(id, period),
		queryFn: ({ signal }) => portfolioApi.depositComparison(id, period, signal),
	})

export const riskQuery = (id: string) =>
	queryOptions({
		queryKey: portfolioKeys.risk(id),
		queryFn: ({ signal }) => portfolioApi.risk(id, signal),
	})

export const versionsQuery = (id: string) =>
	queryOptions({
		queryKey: portfolioKeys.versions(id),
		queryFn: ({ signal }) => portfolioApi.versions(id, signal),
	})

export const versionQuery = (versionId: string) =>
	queryOptions({
		queryKey: portfolioKeys.version(versionId),
		queryFn: ({ signal }) => portfolioApi.version(versionId, signal),
		staleTime: Infinity,
	})

export const observationQuery = (id: string) =>
	queryOptions({
		queryKey: portfolioKeys.observation(id),
		queryFn: ({ signal }) => portfolioApi.observation(id, signal),
	})

export const optimizationQuery = (runId: string) =>
	queryOptions({
		queryKey: portfolioKeys.optimization(runId),
		queryFn: ({ signal }) => portfolioApi.optimization(runId, signal),
		refetchInterval: (query) => {
			const status = query.state.data?.status
			return status === 'QUEUED' || status === 'RUNNING'
				? POLL_INTERVAL_MS
				: false
		},
	})

export const importQuery = (id: string) =>
	queryOptions({
		queryKey: portfolioKeys.import(id),
		queryFn: ({ signal }) => portfolioApi.import(id, signal),
	})

export const scenarioQuery = (id: string, request: ScenarioRequest) =>
	queryOptions({
		queryKey: portfolioKeys.scenario(id, request),
		queryFn: ({ signal }) => portfolioApi.evaluateScenario(id, request, signal),
		staleTime: 60_000,
		retry: false,
	})

export const holdingsQuery = (request: HoldingsRequest) =>
	queryOptions({
		queryKey: portfolioKeys.holdings(request),
		queryFn: ({ signal }) => portfolioApi.evaluateHoldings(request, signal),
		staleTime: 60_000,
		retry: false,
	})
