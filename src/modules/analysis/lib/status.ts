import type { RunResponse } from '@/shared/api/contract'
import type { BadgeVariant } from '@/shared/components/ui/badge'

export type RunStatus = RunResponse['status']
export type RunFilter = 'ALL' | 'READY' | 'INFEASIBLE'

export const statusMeta: Record<
	RunStatus,
	{ label: string; variant: BadgeVariant }
> = {
	QUEUED: { label: 'В очереди', variant: 'info' },
	RUNNING: { label: 'Считаем', variant: 'info' },
	READY: { label: 'Портфель найден', variant: 'positive' },
	INFEASIBLE: { label: 'Портфель не найден', variant: 'warning' },
	INSUFFICIENT_DATA: { label: 'Мало данных', variant: 'warning' },
	FAILED: { label: 'Ошибка расчёта', variant: 'negative' },
	CANCELLED: { label: 'Отменён', variant: 'neutral' },
}

export const isPendingStatus = (status: RunStatus) =>
	status === 'QUEUED' || status === 'RUNNING'

export const runFilters: { value: RunFilter; label: string }[] = [
	{ value: 'ALL', label: 'Все' },
	{ value: 'READY', label: 'Найден' },
	{ value: 'INFEASIBLE', label: 'Не найден' },
]
