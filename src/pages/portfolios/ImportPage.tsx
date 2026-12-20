import { PageHeader } from '@/shared/components/elements/PageHeader'
import { ImportUpload } from '@/modules/portfolio'

export function ImportPage() {
	return (
		<div className="flex flex-col gap-6">
			<PageHeader
				backTo={{ to: '/portfolios' }}
				title="Импорт позиций"
			/>
			<ImportUpload />
		</div>
	)
}
