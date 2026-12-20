import type {
	OptimizationResponse,
	RunResponse,
	RunSummaryResponse,
} from '@/shared/api/contract'
import type {
	OptimizationRecord,
	PortfolioRecord,
	RunRecord,
} from '../db/types'
import { omit } from '../lib/object'

const QUEUED_MS = 1200

function phase<T extends string>(
	createdAt: string,
	finishesAt: string,
	finalStatus: T,
	cancelled = false,
): T | 'QUEUED' | 'RUNNING' | 'CANCELLED' {
	if (cancelled) return 'CANCELLED'
	const now = Date.now()
	if (now >= Date.parse(finishesAt)) return finalStatus
	return now - Date.parse(createdAt) < QUEUED_MS ? 'QUEUED' : 'RUNNING'
}

export function runStatus(run: RunRecord) {
	return phase(run.created_at, run.finishes_at, run.final_status, run.cancelled)
}

export function runView(
	run: RunRecord,
	portfolios: PortfolioRecord[],
): RunResponse {
	const status = runStatus(run)
	const finished = status === run.final_status || status === 'CANCELLED'
	return {
		...omit(run, ['user_id', 'final_status', 'cancelled', 'finishes_at']),
		status,
		result: status === 'READY' ? run.result : null,
		reason_code: finished ? run.reason_code : null,
		missing_tickers: finished ? run.missing_tickers : [],
		diagnosis: finished ? run.diagnosis : null,
		started_at: status === 'QUEUED' ? null : run.started_at,
		finished_at: finished ? run.finished_at : null,
		portfolio_id:
			portfolios.find(
				(portfolio) => portfolio.origin_analysis_run_id === run.id,
			)?.id ?? null,
	}
}

export function runSummary(
	run: RunRecord,
	portfolios: PortfolioRecord[],
): RunSummaryResponse {
	const view = runView(run, portfolios)
	return {
		id: view.id,
		status: view.status,
		reason_code: view.reason_code,
		as_of: view.as_of,
		capital_kzt: view.params.capital_kzt,
		horizon_months: view.params.horizon_months,
		max_loss_pct: view.params.max_loss_pct,
		expected_return_pct: view.result?.metrics?.expected_return_pct ?? null,
		positions_count: view.result?.allocation.length ?? 0,
		is_test: true,
		portfolio_id: view.portfolio_id,
		created_at: view.created_at,
		finished_at: view.finished_at,
	}
}

export function optimizationView(
	record: OptimizationRecord,
	currentVersionId: string | undefined,
): OptimizationResponse {
	const status = phase(
		record.created_at,
		record.finishes_at,
		record.final_status,
	)
	const ready = status === 'READY'
	return {
		...omit(record, ['user_id', 'final_status', 'finishes_at']),
		status,
		changes: ready ? record.changes : [],
		metrics_after: ready ? record.metrics_after : null,
		turnover_pct: ready ? record.turnover_pct : null,
		turnover_kzt: ready ? record.turnover_kzt : null,
		reason_code: status === record.final_status ? record.reason_code : null,
		finished_at: status === record.final_status ? record.finished_at : null,
		is_current: record.base_version_id === currentVersionId,
	}
}
