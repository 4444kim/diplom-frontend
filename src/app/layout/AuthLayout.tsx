import { Outlet } from '@tanstack/react-router'
import { BrandMark } from './BrandMark'

export function AuthLayout() {
	return (
		<div className="flex min-h-dvh flex-col bg-background md:grid md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
			<aside className="hidden flex-col justify-between gap-10 border-r bg-card p-10 md:flex">
				<BrandMark caption="виртуальный портфель" />
				<div className="flex max-w-lg flex-col gap-6">
					<p className="text-display leading-tight font-semibold text-balance">
						Портфель под ваш лимит риска, с честным сравнением
					</p>
					<DataGrammar />
					<p className="text-muted-foreground">
						Акции и ETF США на виртуальные деньги. Каждое число подписано: что
						уже произошло, что ожидает модель и что дал бы депозит.
					</p>
				</div>
				<span className="text-sm text-subtle-foreground">
					Дипломный проект. Сделки не совершаются, данные стенда тестовые.
				</span>
			</aside>
			<div className="flex flex-1 flex-col gap-10 px-4 py-6 sm:px-8 md:items-center md:justify-center">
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

/** Иллюстрация трёх видов данных: факт, оценка модели с интервалом и депозит. */
function DataGrammar() {
	return (
		<figure className="flex flex-col gap-3">
			<svg
				viewBox="0 0 480 200"
				className="h-auto w-full"
				role="img"
				aria-label="Пример графика: фактическая стоимость, интервал оценки модели и ступенчатая линия депозита"
			>
				<g stroke="var(--chart-grid)">
					<line
						x1="0"
						x2="480"
						y1="40"
						y2="40"
					/>
					<line
						x1="0"
						x2="480"
						y1="100"
						y2="100"
					/>
					<line
						x1="0"
						x2="480"
						y1="160"
						y2="160"
					/>
				</g>
				<line
					x1="280"
					x2="280"
					y1="10"
					y2="190"
					stroke="var(--chart-crosshair)"
					strokeDasharray="3 4"
				/>
				<path
					d="M280 112 L480 40 L480 176 Z"
					fill="var(--estimate)"
					opacity="0.14"
				/>
				<path
					d="M280 112 C340 98 400 92 480 86"
					fill="none"
					stroke="var(--estimate)"
					strokeWidth="2.5"
					strokeDasharray="7 5"
				/>
				<path
					d="M0 140 H70 V133 H140 V126 H210 V119 H280 V112 H350 V105 H420 V98 H480"
					fill="none"
					stroke="var(--deposit)"
					strokeWidth="2"
				/>
				<path
					d="M0 140 L24 132 L46 146 L70 126 L92 134 L118 108 L140 120 L164 98 L190 116 L214 92 L238 104 L258 96 L280 112"
					fill="none"
					stroke="var(--chart-fact)"
					strokeWidth="2.5"
					strokeLinejoin="round"
				/>
				<circle
					cx="280"
					cy="112"
					r="4"
					fill="var(--chart-fact)"
				/>
			</svg>
			<figcaption className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
				<span className="inline-flex items-center gap-2">
					<span className="h-0.5 w-5 rounded-full bg-(--chart-fact)" />
					Факт
				</span>
				<span className="inline-flex items-center gap-2">
					<span className="h-0.5 w-5 border-t-2 border-dashed border-estimate" />
					Оценка модели
				</span>
				<span className="inline-flex items-center gap-2">
					<span className="h-0.5 w-5 bg-deposit" />
					Депозит
				</span>
			</figcaption>
		</figure>
	)
}
