import { Link } from '@tanstack/react-router'
import { AlertsButton } from './AlertsButton'
import { BrandMark } from './BrandMark'
import type { Navigation } from './navigation'

export function SideNav({ navigation }: { navigation: Navigation }) {
	return (
		<aside
			data-print-hidden
			className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-8 border-r bg-card px-4 py-6 md:flex lg:w-64"
		>
			<div className="flex items-center justify-between gap-2 px-2">
				<BrandMark
					home={navigation.items[0]?.to}
					caption={navigation.caption}
				/>
				{navigation.withAlerts && <AlertsButton />}
			</div>
			<nav aria-label="Основная навигация">
				<ul className="flex flex-col gap-1">
					{navigation.items.map((item) => (
						<li key={item.to}>
							<Link
								to={item.to}
								activeOptions={{ exact: item.exact }}
								className="flex h-11 items-center gap-3 rounded-md px-3 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground data-[status=active]:bg-secondary data-[status=active]:font-medium data-[status=active]:text-secondary-foreground"
							>
								<item.icon className="size-5" />
								{item.label}
							</Link>
						</li>
					))}
				</ul>
			</nav>
			<p className="mt-auto px-3 text-xs text-subtle-foreground">
				Исследовательский прототип. Деньги виртуальные, сделки не совершаются.
			</p>
		</aside>
	)
}
