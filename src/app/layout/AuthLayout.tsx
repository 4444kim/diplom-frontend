import { Outlet } from '@tanstack/react-router'
import { BrandMark } from './BrandMark'

export function AuthLayout() {
	return (
		<div className="flex min-h-dvh flex-col bg-card md:grid md:grid-cols-2 md:bg-background">
			<aside className="hidden flex-col justify-between bg-primary p-10 text-primary-foreground md:flex">
				<span className="text-lg font-semibold">Investment DSS</span>
				<div className="flex max-w-md flex-col gap-4">
					<p className="text-display leading-tight font-semibold">
						Портфель под ваш лимит риска
					</p>
					<p className="text-primary-foreground/80">
						Акции и ETF США, виртуальные деньги и прозрачное объяснение каждого
						решения.
					</p>
				</div>
				<span className="text-sm text-primary-foreground/60">
					Дипломный проект · данные могут быть тестовыми
				</span>
			</aside>
			<div className="flex flex-1 flex-col gap-10 px-4 py-6 sm:px-8 md:items-center md:justify-center md:bg-card">
				<div className="md:hidden">
					<BrandMark caption="виртуальный портфель" />
				</div>
				<div className="flex w-full flex-1 justify-center md:flex-none">
					<Outlet />
				</div>
			</div>
		</div>
	)
}
