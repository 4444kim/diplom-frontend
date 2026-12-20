import { Card, CardContent } from '@/shared/components/ui/card'

const points = [
	{
		title: 'Это исследовательская аналитика',
		text: 'Сервис создан в рамках дипломной работы и не является инвестиционной рекомендацией или брокерской услугой.',
	},
	{
		title: 'Деньги виртуальные',
		text: 'Портфели существуют только в приложении. Сделки не совершаются, средства не принимаются и не хранятся.',
	},
	{
		title: 'Гарантий нет',
		text: 'Оценки доходности и риска строятся по прошлым данным. Рынок может вести себя иначе, а потери — превысить оценку.',
	},
	{
		title: 'Налоги и комиссии не учтены',
		text: 'Реальный результат будет отличаться на величину комиссий брокера, спредов и налогов.',
	},
	{
		title: 'Данные могут быть тестовыми',
		text: 'Пока подключён тестовый источник котировок. Такие данные помечены в интерфейсе.',
	},
]

export function LimitationsView() {
	return (
		<Card>
			<CardContent className="flex flex-col divide-y">
				{points.map((point) => (
					<div
						key={point.title}
						className="flex flex-col gap-1 py-4 first:pt-0 last:pb-0"
					>
						<h2 className="text-base font-medium">{point.title}</h2>
						<p className="text-sm text-muted-foreground">{point.text}</p>
					</div>
				))}
			</CardContent>
		</Card>
	)
}
