import { useParams } from '@tanstack/react-router'
import { PageHeader } from '@/shared/components/elements/PageHeader'
import { ImportReview } from '@/modules/portfolio'

export function ImportReviewPage() {
	const { importId } = useParams({ from: '/_app/portfolios/import/$importId' })
	return (
		<div className="flex flex-col gap-6">
			<PageHeader
				backTo={{ to: '/portfolios/import' }}
				title="Проверка позиций"
			/>
			<ImportReview importId={importId} />
		</div>
	)
}
