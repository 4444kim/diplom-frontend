import { Outlet } from '@tanstack/react-router'
import { BottomNav } from './BottomNav'
import { MobileHeader } from './MobileHeader'
import type { Navigation } from './navigation'
import { SideNav } from './SideNav'
import { useSessionWatch } from './useSessionWatch'

export function Shell({ navigation }: { navigation: Navigation }) {
	useSessionWatch()
	return (
		<div className="flex min-h-dvh">
			<SideNav navigation={navigation} />
			<div className="flex min-w-0 flex-1 flex-col">
				<MobileHeader navigation={navigation} />
				{navigation.virtualNotice && <VirtualModeStrip />}
				<main className="mx-auto w-full max-w-content flex-1 px-4 pt-5 pb-[calc(var(--nav-bottom-height)+var(--safe-bottom)+1.5rem)] sm:px-6 md:px-8 md:pt-7 md:pb-12">
					<Outlet />
				</main>
			</div>
			<BottomNav navigation={navigation} />
		</div>
	)
}

/** Постоянное напоминание на широком экране: сервис работает только с виртуальными деньгами. */
function VirtualModeStrip() {
	return (
		<p
			data-print-hidden
			className="hidden h-9 items-center border-b px-8 text-xs text-muted-foreground md:flex"
		>
			<span
				aria-hidden
				className="mr-2 size-1.5 rounded-full bg-estimate"
			/>
			Виртуальный режим: портфели и деньги условные, сделки не совершаются,
			прогноз не гарантирует результат.
		</p>
	)
}
