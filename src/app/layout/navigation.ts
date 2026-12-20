import {
	ChartCandlestick,
	Database,
	FolderOpen,
	House,
	LayoutDashboard,
	Sparkles,
	UserRound,
	Users,
	type LucideIcon,
} from 'lucide-react'

export interface NavItem {
	to:
		| '/'
		| '/market'
		| '/analysis'
		| '/portfolios'
		| '/profile'
		| '/admin'
		| '/admin/users'
		| '/admin/data'
		| '/admin/account'
	label: string
	icon: LucideIcon
	exact?: boolean
}

export interface Navigation {
	items: NavItem[]
	withAlerts: boolean
	/** Показывать полосу «виртуальный режим» на широком экране. */
	virtualNotice: boolean
	caption: string
}

export const investorNavigation: Navigation = {
	withAlerts: true,
	virtualNotice: true,
	caption: 'виртуальный портфель',
	items: [
		{ to: '/', label: 'Главная', icon: House, exact: true },
		{ to: '/market', label: 'Рынок', icon: ChartCandlestick },
		{ to: '/analysis', label: 'Анализ', icon: Sparkles },
		{ to: '/portfolios', label: 'Портфели', icon: FolderOpen },
		{ to: '/profile', label: 'Профиль', icon: UserRound },
	],
}

export const adminNavigation: Navigation = {
	withAlerts: false,
	virtualNotice: false,
	caption: 'администрирование',
	items: [
		{ to: '/admin', label: 'Обзор', icon: LayoutDashboard, exact: true },
		{ to: '/admin/users', label: 'Пользователи', icon: Users },
		{ to: '/admin/data', label: 'Данные', icon: Database },
		{ to: '/admin/account', label: 'Аккаунт', icon: UserRound },
	],
}
