import type { ObservationSummaryResponse } from '@/shared/api/contract'
import { Badge } from '@/shared/components/ui/badge'

const meta = {
	NOT_STARTED: null,
	ACTIVE: { label: 'Идёт наблюдение', variant: 'info' },
	COMPLETED: { label: 'Наблюдение завершено', variant: 'neutral' },
} as const

export function ObservationBadge({
	status,
}: {
	status: ObservationSummaryResponse['status']
}) {
	const item = meta[status]
	return item ? <Badge variant={item.variant}>{item.label}</Badge> : null
}
