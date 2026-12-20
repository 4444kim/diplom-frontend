import { Link } from '@tanstack/react-router'
import { MapPinOff } from 'lucide-react'
import { EmptyState } from '@/shared/components/elements/EmptyState'
import { Button } from '@/shared/components/ui/button'

export function NotFoundPage() {
	return (
		<EmptyState
			icon={MapPinOff}
			title="Страница не найдена"
			description="Возможно, ссылка устарела или в ней опечатка."
			action={
				<Button asChild>
					<Link to="/">На главную</Link>
				</Button>
			}
		/>
	)
}
