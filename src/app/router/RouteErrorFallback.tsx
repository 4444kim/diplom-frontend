import { useQueryErrorResetBoundary } from '@tanstack/react-query'
import { useRouter, type ErrorComponentProps } from '@tanstack/react-router'
import { ErrorState } from '@/shared/components/elements/ErrorState'

export function RouteErrorFallback({ error, reset }: ErrorComponentProps) {
	const router = useRouter()
	const queryReset = useQueryErrorResetBoundary()

	return (
		<div className="mx-auto w-full max-w-content p-4">
			<ErrorState
				error={error}
				title="Страница не загрузилась"
				onRetry={() => {
					queryReset.reset()
					reset()
					void router.invalidate()
				}}
			/>
		</div>
	)
}
