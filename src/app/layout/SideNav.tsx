import { Link } from '@tanstack/react-router'
import { AlertsButton } from './AlertsButton'
import type { Navigation } from './navigation'

/**
 * Узкая навигационная колонка на планшете и десктопе.
 * Активный раздел отмечен полосой слева и светлым текстом, а не только цветом иконки.
 */
export function SideNav({ navigation }: { navigation: Navigation }) {
	const home = navigation.items[0]?.to ?? '/'
	return (
		<aside
			data-print-hidden
			className="sticky top-0 hidden h-dvh w-rail shrink-0 flex-col items-stretch border-r bg-card py-4 md:flex"
		>
			<Link
				to={home}
				aria-label="Investment DSS, на главную"
				className="mx-auto mb-6 flex size-10 items-center justify-center rounded-md"
			>
				<img
					src="/favicon.svg"
					alt=""
					className="size-9"
				/>
			</Link>
			<nav
				aria-label="Основная навигация"
				className="flex-1"
			>
				<ul className="flex flex-col gap-1">
					{navigation.items.map((item) => (
						<li key={item.to}>
							<Link
								to={item.to}
								activeOptions={{ exact: item.exact }}
								className="group relative flex h-15 flex-col items-center justify-center gap-1 px-1 text-[0.6875rem] leading-none text-muted-foreground transition-colors duration-(--duration-fast) hover:text-foreground data-[status=active]:text-foreground"
							>
								<span
									aria-hidden
									className="absolute inset-y-2 left-0 w-0.75 rounded-r-full bg-primary opacity-0 transition-opacity group-data-[status=active]:opacity-100"
								/>
								<span className="flex size-9 items-center justify-center rounded-md transition-colors group-hover:bg-muted group-data-[status=active]:bg-muted">
									<item.icon className="size-5" />
								</span>
								<span className="max-w-full truncate">{item.label}</span>
							</Link>
						</li>
					))}
				</ul>
			</nav>
			{navigation.withAlerts && (
				<div className="flex justify-center">
					<AlertsButton />
				</div>
			)}
		</aside>
	)
}
