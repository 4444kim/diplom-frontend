import { useSearch } from '@tanstack/react-router'
import { PageHeader } from '@/shared/components/elements/PageHeader'
import { ProfileEditor } from '@/modules/risk-profile'

export function ParametersEditPage() {
	const { field, value } = useSearch({ from: '/_app/profile/parameters/edit' })
	return (
		<div className="flex max-w-xl flex-col gap-6">
			<PageHeader
				backTo={{ to: '/profile/parameters' }}
				title="Изменить параметры"
			/>
			<ProfileEditor
				suggestion={field && value !== undefined ? { field, value } : undefined}
			/>
		</div>
	)
}
