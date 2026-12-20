import { PageHeader } from '@/shared/components/elements/PageHeader'
import { ProfileEditor } from '@/modules/risk-profile'

export function ParametersEditPage() {
	return (
		<div className="flex max-w-xl flex-col gap-6">
			<PageHeader
				backTo={{ to: '/profile/parameters' }}
				title="Изменить параметры"
			/>
			<ProfileEditor />
		</div>
	)
}
