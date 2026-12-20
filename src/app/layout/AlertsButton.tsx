import { Link } from '@tanstack/react-router'
import { Bell } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { useUnreadCount } from '@/modules/alerts/light'

export function AlertsButton() {
	const unread = useUnreadCount()
	const count = unread.data ?? 0
	return (
		<Button
			asChild
			variant="ghost"
			size="icon"
			className="relative"
		>
			<Link
				to="/alerts"
				aria-label={
					count ? `Уведомления, непрочитанных: ${count}` : 'Уведомления'
				}
			>
				<Bell />
				{count > 0 && (
					<span className="absolute top-2 right-2 flex size-4 items-center justify-center rounded-full bg-negative text-[0.625rem] font-semibold text-primary-foreground">
						{count > 9 ? '9+' : count}
					</span>
				)}
			</Link>
		</Button>
	)
}
