import { Badge } from '@/shared/components/ui/badge'
import { statusMeta, type RunStatus } from '../../lib/status'

export function RunStatusBadge({ status }: { status: RunStatus }) {
	const meta = statusMeta[status]
	return <Badge variant={meta.variant}>{meta.label}</Badge>
}
