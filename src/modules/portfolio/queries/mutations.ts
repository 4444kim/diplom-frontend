import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type {
	CreateImportRequest,
	CreateOptimizationRequest,
	ImportResponse,
	SaveScenarioRequest,
	SaveHoldingsRequest,
	UpdateImportRowRequest,
} from '@/shared/api/contract'
import { errorMessage } from '@/shared/api/errors'
import { alertsKey, homeKey } from '@/shared/api/queryKeys'
import { portfolioApi } from '../api/portfolio.api'
import { portfolioKeys } from './keys'

function useInvalidate() {
	const queryClient = useQueryClient()
	return (id?: string) => {
		void queryClient.invalidateQueries({
			queryKey: id ? portfolioKeys.detail(id) : portfolioKeys.all,
		})
		void queryClient.invalidateQueries({ queryKey: portfolioKeys.lists() })
		void queryClient.invalidateQueries({ queryKey: homeKey })
		void queryClient.invalidateQueries({ queryKey: alertsKey })
	}
}

export function useSavePortfolio() {
	const queryClient = useQueryClient()
	const invalidate = useInvalidate()
	return useMutation({
		mutationFn: ({
			runId,
			name,
			idempotencyKey,
		}: {
			runId: string
			name?: string
			idempotencyKey: string
		}) => portfolioApi.save({ analysis_run_id: runId, name }, idempotencyKey),
		onSuccess: (portfolio) => {
			queryClient.setQueryData(portfolioKeys.detail(portfolio.id), portfolio)
			invalidate()
			toast.success(`Портфель «${portfolio.name}» сохранён`)
		},
	})
}

export function useRenamePortfolio(id: string) {
	const queryClient = useQueryClient()
	const invalidate = useInvalidate()
	return useMutation({
		mutationFn: (name: string) => portfolioApi.rename(id, name),
		onSuccess: (portfolio) => {
			queryClient.setQueryData(portfolioKeys.detail(id), portfolio)
			invalidate(id)
			toast.success('Название сохранено')
		},
	})
}

export function useArchivePortfolio(id: string) {
	const invalidate = useInvalidate()
	return useMutation({
		mutationFn: () => portfolioApi.archive(id),
		onSuccess: () => {
			invalidate(id)
			toast.success('Портфель перенесён в архив')
		},
		onError: (error) => toast.error(errorMessage(error)),
	})
}

export function useStartObservation(id: string) {
	const invalidate = useInvalidate()
	return useMutation({
		mutationFn: ({
			horizonMonths,
			idempotencyKey,
		}: {
			horizonMonths?: number
			idempotencyKey: string
		}) =>
			portfolioApi.startObservation(
				id,
				{ horizon_months: horizonMonths },
				idempotencyKey,
			),
		onSuccess: () => {
			invalidate(id)
			toast.success('Наблюдение запущено')
		},
		onError: (error) => toast.error(errorMessage(error)),
	})
}

export function useCompleteObservation(id: string) {
	const invalidate = useInvalidate()
	return useMutation({
		mutationFn: (idempotencyKey: string) =>
			portfolioApi.completeObservation(id, idempotencyKey),
		onSuccess: () => {
			invalidate(id)
			toast.success('Наблюдение завершено')
		},
		onError: (error) => toast.error(errorMessage(error)),
	})
}

export function useOptimize(id: string) {
	const queryClient = useQueryClient()
	return useMutation({
		mutationFn: ({
			body,
			idempotencyKey,
		}: {
			body: CreateOptimizationRequest
			idempotencyKey: string
		}) => portfolioApi.optimize(id, body, idempotencyKey),
		onSuccess: (run) =>
			queryClient.setQueryData(portfolioKeys.optimization(run.id), run),
	})
}

export function useSaveOptimization(portfolioId: string, runId: string) {
	const invalidate = useInvalidate()
	const queryClient = useQueryClient()
	return useMutation({
		mutationFn: (idempotencyKey: string) =>
			portfolioApi.saveOptimization(runId, idempotencyKey),
		onSuccess: (version) => {
			invalidate(portfolioId)
			void queryClient.invalidateQueries({
				queryKey: portfolioKeys.optimization(runId),
			})
			toast.success(`Сохранена версия ${version.version}`)
		},
	})
}

function useImportCache() {
	const queryClient = useQueryClient()
	return (record: ImportResponse) =>
		queryClient.setQueryData(portfolioKeys.import(record.id), record)
}

export function useCreateImport() {
	const cache = useImportCache()
	return useMutation({
		mutationFn: (body: CreateImportRequest) => portfolioApi.createImport(body),
		onSuccess: cache,
	})
}

export function useUpdateImportRow() {
	const cache = useImportCache()
	return useMutation({
		mutationFn: ({
			rowId,
			body,
		}: {
			rowId: string
			body: UpdateImportRowRequest
		}) => portfolioApi.updateImportRow(rowId, body),
		onSuccess: cache,
		onError: (error) => toast.error(errorMessage(error)),
	})
}

export function useDeleteImportRow() {
	const cache = useImportCache()
	return useMutation({
		mutationFn: portfolioApi.deleteImportRow,
		onSuccess: cache,
		onError: (error) => toast.error(errorMessage(error)),
	})
}

export function useConfirmImport(id: string) {
	const cache = useImportCache()
	const invalidate = useInvalidate()
	return useMutation({
		mutationFn: ({
			name,
			idempotencyKey,
		}: {
			name?: string
			idempotencyKey: string
		}) => portfolioApi.confirmImport(id, { name }, idempotencyKey),
		onSuccess: (record) => {
			cache(record)
			invalidate()
			toast.success('Портфель импортирован')
		},
	})
}

export function useSaveScenario(id: string) {
	const invalidate = useInvalidate()
	return useMutation({
		mutationFn: ({
			body,
			idempotencyKey,
		}: {
			body: SaveScenarioRequest
			idempotencyKey: string
		}) => portfolioApi.saveScenario(id, body, idempotencyKey),
		onSuccess: (version) => {
			invalidate(id)
			toast.success(`Сохранена версия ${version.version}`)
		},
	})
}

export function useSaveHoldings() {
	const queryClient = useQueryClient()
	const invalidate = useInvalidate()
	return useMutation({
		mutationFn: ({
			body,
			idempotencyKey,
		}: {
			body: SaveHoldingsRequest
			idempotencyKey: string
		}) => portfolioApi.saveHoldings(body, idempotencyKey),
		onSuccess: (portfolio) => {
			queryClient.setQueryData(portfolioKeys.detail(portfolio.id), portfolio)
			invalidate()
			toast.success(`Портфель «${portfolio.name}» сохранён`)
		},
	})
}
