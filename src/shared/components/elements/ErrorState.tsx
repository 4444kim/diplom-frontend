import { RotateCw, TriangleAlert } from 'lucide-react'
import { errorMessage, isApiError } from '@/shared/api/errors'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/components/ui/button'

interface ErrorStateProps {
	error: unknown
	title?: string
	onRetry?: () => void
	className?: string
}

export function ErrorState({
	error,
	title = 'Не удалось загрузить данные',
	onRetry,
	className,
}: ErrorStateProps) {
	const requestId = isApiError(error) ? error.requestId : null
	return (
		<div
			role="alert"
			className={cn(
				'flex flex-col items-start gap-3 rounded-lg border border-negative/20 bg-negative-soft p-4',
				className,
			)}
		>
			<div className="flex items-start gap-3">
				<TriangleAlert
					aria-hidden
					className="mt-0.5 size-5 shrink-0 text-negative"
				/>
				<div className="flex flex-col gap-1">
					<p className="font-medium text-negative">{title}</p>
					<p className="text-sm text-foreground/80">{errorMessage(error)}</p>
					{requestId && (
						<p className="text-xs text-muted-foreground">
							Код запроса: {requestId}
						</p>
					)}
				</div>
			</div>
			{onRetry && (
				<Button
					variant="outline"
					size="sm"
					onClick={onRetry}
				>
					<RotateCw />
					Повторить
				</Button>
			)}
		</div>
	)
}
