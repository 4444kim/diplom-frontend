import { Link } from '@tanstack/react-router'
import { ChartPie, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/components/ui/button'
import { markIntroSeen } from '../lib/intro'

const cards = [
	{
		icon: ShieldCheck,
		title: 'Инвестируйте с пониманием риска',
		text: 'Вы задаёте, сколько готовы временно потерять. Модель подбирает виртуальный портфель только в этих рамках.',
	},
	{
		icon: ChartPie,
		title: 'Решения на проверяемых данных',
		text: 'Каждый вывод — с составом, обоснованием, датой данных и честными ограничениями модели.',
	},
]

export function IntroCards() {
	const [index, setIndex] = useState(0)
	const card = cards[index] ?? cards[0]
	const last = index === cards.length - 1
	if (!card) return null

	return (
		<div className="flex w-full max-w-sm flex-col gap-8">
			<div
				key={index}
				className="flex animate-in flex-col gap-6 duration-(--duration-slow) fade-in"
			>
				<span className="flex size-16 items-center justify-center rounded-2xl bg-secondary text-primary">
					<card.icon className="size-8" />
				</span>
				<div className="flex flex-col gap-2">
					<h1 className="text-title">{card.title}</h1>
					<p className="text-muted-foreground">{card.text}</p>
				</div>
			</div>
			<div
				className="flex gap-2"
				aria-label={`Карточка ${index + 1} из ${cards.length}`}
			>
				{cards.map((item, position) => (
					<span
						key={item.title}
						className={cn(
							'h-1.5 rounded-full bg-border transition-all',
							position === index ? 'w-6 bg-primary' : 'w-1.5',
						)}
					/>
				))}
			</div>
			<div className="flex flex-col gap-2">
				{last ? (
					<Button
						asChild
						size="lg"
					>
						<Link
							to="/register"
							onClick={markIntroSeen}
						>
							Начать
						</Link>
					</Button>
				) : (
					<Button
						size="lg"
						onClick={() => setIndex(index + 1)}
					>
						Далее
					</Button>
				)}
				<Button
					asChild
					variant="ghost"
					size="lg"
				>
					<Link
						to="/login"
						onClick={markIntroSeen}
					>
						У меня есть аккаунт
					</Link>
				</Button>
			</div>
		</div>
	)
}
