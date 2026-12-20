import { useParams } from '@tanstack/react-router'
import { PageHeader } from '@/shared/components/elements/PageHeader'
import { ReportBuilder } from '@/modules/report'

export function ReportPage() {
	const { runId } = useParams({ from: '/_app/analysis/$runId/report' })
	return (
		<div className="flex flex-col gap-6">
			<div data-print-hidden>
				<PageHeader
					backTo={{ to: '/analysis/$runId', params: { runId } }}
					title="Отчёт"
					description="Выберите разделы и сохраните документ в PDF."
				/>
			</div>
			<ReportBuilder runId={runId} />
		</div>
	)
}
