import { PageHeader } from '@/shared/components/elements/PageHeader'
import { RunHistory } from '@/modules/analysis'

export function HistoryPage() {
	return (
		<div className="flex flex-col gap-6">
			<PageHeader
				backTo={{ to: '/analysis' }}
				title="История анализов"
				description="Каждый расчёт хранится с параметрами на момент запуска."
			/>
			<RunHistory />
		</div>
	)
}
