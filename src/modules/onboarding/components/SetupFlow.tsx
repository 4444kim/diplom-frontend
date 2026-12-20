import { useNavigate } from '@tanstack/react-router'
import { useIdempotencyKey } from '@/shared/hooks/useIdempotencyKey'
import { useStartAnalysis } from '@/modules/analysis'
import { ProfileWizard, useCreateProfile } from '@/modules/risk-profile'

export function SetupFlow() {
	const navigate = useNavigate()
	const create = useCreateProfile()
	const start = useStartAnalysis()
	const idempotency = useIdempotencyKey()

	return (
		<ProfileWizard
			submitLabel="Провести анализ"
			pending={create.isPending || start.isPending}
			error={create.error ?? start.error}
			onSubmit={(request) =>
				create.mutate(request, {
					onSuccess: () =>
						start.mutate(
							{ body: {}, idempotencyKey: idempotency.key },
							{
								onSuccess: (run) =>
									void navigate({
										to: '/analysis/$runId',
										params: { runId: run.id },
									}),
							},
						),
				})
			}
		/>
	)
}
