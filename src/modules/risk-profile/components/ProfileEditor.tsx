import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import { CardSkeleton } from '@/shared/components/elements/Skeletons'
import { useCreateProfile } from '../queries/mutations'
import { useCurrentProfile } from '../queries/queries'
import type { ParameterSuggestion } from '../search'
import { ProfileWizard } from './ProfileWizard'

export function ProfileEditor({
	suggestion,
}: {
	suggestion?: ParameterSuggestion
}) {
	const navigate = useNavigate()
	const profile = useCurrentProfile()
	const create = useCreateProfile()

	if (profile.isPending) return <CardSkeleton lines={6} />
	if (profile.isError)
		return (
			<ErrorState
				error={profile.error}
				onRetry={() => void profile.refetch()}
			/>
		)

	return (
		<ProfileWizard
			profile={profile.data}
			suggestion={suggestion}
			submitLabel="Сохранить параметры"
			pending={create.isPending}
			error={create.error}
			onSubmit={(request) =>
				create.mutate(request, {
					onSuccess: () => {
						toast.success('Параметры сохранены', {
							description:
								'Прошлые анализы остались в истории с прежними параметрами.',
							action: {
								label: 'Провести анализ',
								onClick: () => void navigate({ to: '/analysis' }),
							},
						})
						void navigate({ to: '/profile/parameters' })
					},
				})
			}
		/>
	)
}
