import { Link, type LinkOptions } from '@tanstack/react-router'
import {
	FileSearch,
	FolderInput,
	FolderOpen,
	Sparkles,
	UserRound,
	type LucideIcon,
} from 'lucide-react'
import type { HomeResponse } from '@/shared/api/contract'

interface Action {
	id: string
	label: string
	icon: LucideIcon
	link: LinkOptions
}

/** Быстрые действия главной (Flow 2.2). Набор зависит от того, есть ли портфель и анализ. */
export function QuickActions({ home }: { home: HomeResponse }) {
	const actions: Action[] = [
		{
			id: 'analysis',
			label: 'Новый анализ',
			icon: Sparkles,
			link: { to: '/analysis' },
		},
		{
			id: 'existing',
			label: 'Добавить свои активы',
			icon: FolderInput,
			link: { to: '/portfolios/holdings' },
		},
		...(home.portfolio
			? [
					{
						id: 'portfolio',
						label: 'Открыть портфель',
						icon: FolderOpen,
						link: {
							to: '/portfolios/$portfolioId',
							params: { portfolioId: home.portfolio.id },
						},
					} satisfies Action,
				]
			: []),
		...(home.latest_run
			? [
					{
						id: 'recommendation',
						label: 'Последняя рекомендация',
						icon: FileSearch,
						link: {
							to: '/analysis/$runId',
							params: { runId: home.latest_run.id },
						},
					} satisfies Action,
				]
			: []),
		{
			id: 'profile',
			label: 'Мой профиль',
			icon: UserRound,
			link: { to: '/profile' },
		},
	]
	return (
		<nav aria-label="Быстрые действия">
			<ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-1">
				{actions.map((action) => (
					<li key={action.id}>
						<Link
							{...action.link}
							className="flex h-12 items-center gap-3 rounded-md border bg-card px-3 text-sm transition-colors hover:border-border-strong hover:bg-muted/50 active:bg-muted"
						>
							<action.icon
								aria-hidden
								className="size-4 shrink-0 text-primary"
							/>
							<span className="truncate">{action.label}</span>
						</Link>
					</li>
				))}
			</ul>
		</nav>
	)
}
