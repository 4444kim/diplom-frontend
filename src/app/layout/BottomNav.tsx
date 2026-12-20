import { Link } from '@tanstack/react-router'
import { cn } from '@/shared/lib/cn'
import type { Navigation } from './navigation'

export function BottomNav({ navigation }: { navigation: Navigation }) {
	return (
		<nav
			aria-label="Основная навигация"
			data-print-hidden
			className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 pb-(--safe-bottom) backdrop-blur md:hidden"
		>
			<ul
				className={cn(
					'grid h-(--nav-bottom-height)',
					navigation.items.length === 4 ? 'grid-cols-4' : 'grid-cols-5',
				)}
			>
				{navigation.items.map((item) => (
					<li key={item.to}>
						<Link
							to={item.to}
							activeOptions={{ exact: item.exact }}
							className="flex h-full flex-col items-center justify-center gap-1 text-[0.6875rem] text-muted-foreground data-[status=active]:font-medium data-[status=active]:text-primary"
						>
							<item.icon className="size-5" />
							{item.label}
						</Link>
					</li>
				))}
			</ul>
		</nav>
	)
}
