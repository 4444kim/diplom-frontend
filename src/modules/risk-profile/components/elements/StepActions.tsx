import type { ReactNode } from 'react'
import { Button } from '@/shared/components/ui/button'

export function StepActions({
	onBack,
	children,
}: {
	onBack?: () => void
	children: ReactNode
}) {
	return (
		<div className="sticky bottom-0 -mx-4 flex gap-3 border-t bg-background/95 px-4 pt-3 pb-[calc(0.75rem+var(--safe-bottom))] backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0 sm:pb-0 sm:backdrop-blur-none">
			{onBack && (
				<Button
					type="button"
					variant="outline"
					size="lg"
					onClick={onBack}
				>
					Назад
				</Button>
			)}
			{children}
		</div>
	)
}
