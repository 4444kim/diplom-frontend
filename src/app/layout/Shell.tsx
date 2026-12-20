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
				<main className="mx-auto w-full max-w-content flex-1 px-4 pt-5 pb-[calc(var(--nav-bottom-height)+var(--safe-bottom)+1.5rem)] sm:px-6 md:pt-8 md:pb-12">
					<Outlet />
				</main>
			</div>
			<BottomNav navigation={navigation} />
		</div>
	)
}
