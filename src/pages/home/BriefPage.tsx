import { PageHeader } from '@/shared/components/elements/PageHeader'
import { DailyBrief } from '@/modules/home'

export function BriefPage() {
	return (
		<div className="flex flex-col gap-6">
			<PageHeader
				backTo={{ to: '/' }}
				title="Сводка за день"
			/>
			<DailyBrief />
		</div>
	)
}
