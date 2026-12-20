import { Outlet } from '@tanstack/react-router'
import { BrandMark } from './BrandMark'
import { useSessionWatch } from './useSessionWatch'

export function FocusLayout() {
	useSessionWatch()
	return (
		<div className="flex min-h-dvh flex-col">
			<header className="flex h-14 items-center border-b px-4 sm:px-6">
				<BrandMark caption="виртуальный портфель" />
			</header>
			<main className="mx-auto w-full max-w-xl flex-1 px-4 py-6 sm:py-10">
				<Outlet />
			</main>
		</div>
	)
}
