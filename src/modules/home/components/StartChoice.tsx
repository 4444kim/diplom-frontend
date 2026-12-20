import { Link } from '@tanstack/react-router'
import {
	ChevronRight,
	FolderInput,
	Sparkles,
	type LucideIcon,
} from 'lucide-react'
import type { LinkOptions } from '@tanstack/react-router'

interface Choice {
	title: string
	text: string
	icon: LucideIcon
	link: LinkOptions
}

const choices: Choice[] = [
	{
		title: 'Собрать новый портфель',
		text: 'Модель подберёт акции и ETF США под вашу сумму, срок и допустимую потерю, сравнит результат с депозитом или объяснит, почему подходящего портфеля нет.',
		icon: Sparkles,
		link: { to: '/analysis' },
	},
	{
		title: 'У меня уже есть инвестиции',
		text: 'Внесите активы, которые у вас уже есть: тикер, количество и цену покупки. Система оценит риск, концентрацию и сравнит портфель с депозитом.',
		icon: FolderInput,
		link: { to: '/portfolios/holdings' },
	},
]

/** Выбор начального сценария (Flow 1.4), пока у пользователя нет портфеля. */
export function StartChoice() {
	return (
		<section
			aria-labelledby="start-choice-title"
			className="flex flex-col gap-4"
		>
			<div className="flex flex-col gap-1">
				<h2
					id="start-choice-title"
					className="text-title font-semibold"
				>
					С чего начнём?
				</h2>
				<p className="max-w-prose text-muted-foreground">
					Портфели и деньги в сервисе виртуальные. Сделки не совершаются.
				</p>
			</div>
			<ul className="grid gap-3 md:grid-cols-2">
				{choices.map((choice) => (
					<li key={choice.title}>
						<Link
							{...choice.link}
							className="group flex h-full items-start gap-4 rounded-lg border bg-card p-5 transition-colors hover:border-primary/60"
						>
							<span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
								<choice.icon className="size-5" />
							</span>
							<span className="flex flex-1 flex-col gap-1">
								<span className="font-semibold">{choice.title}</span>
								<span className="text-sm text-muted-foreground">
									{choice.text}
								</span>
							</span>
							<ChevronRight
								aria-hidden
								className="mt-2 size-4 text-subtle-foreground transition-transform group-hover:translate-x-0.5"
							/>
						</Link>
					</li>
				))}
			</ul>
		</section>
	)
}
