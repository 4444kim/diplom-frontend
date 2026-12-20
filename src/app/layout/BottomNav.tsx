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
							className="group relative flex h-full flex-col items-center justify-center gap-1 text-[0.6875rem] text-muted-foreground transition-colors duration-(--duration-fast) active:text-foreground data-[status=active]:font-medium data-[status=active]:text-foreground"
						>
							<span
								aria-hidden
								className="absolute inset-x-5 top-0 h-0.5 rounded-b-full bg-primary opacity-0 group-data-[status=active]:opacity-100"
							/>
							<item.icon className="size-5 group-data-[status=active]:text-primary" />
							{item.label}
						</Link>
					</li>
				))}
			</ul>
		</nav>
	)
}
