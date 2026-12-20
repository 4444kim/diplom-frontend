import { Check, LoaderCircle } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import type { RunResponse } from '@/shared/api/contract'
import { formatDateTime } from '@/shared/finance/format'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/components/ui/button'
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from '@/shared/components/ui/card'
import { useCancelRun } from '../queries/mutations'

const stages = [
	'Загружаем котировки и курс USD/KZT',
	'Оцениваем риск каждого инструмента',
	'Подбираем распределение под ваш лимит',
	'Готовим объяснение результата',
]

export function RunProgress({ run }: { run: RunResponse }) {
	const cancel = useCancelRun()
	const active = run.status === 'QUEUED' ? 0 : 2

	return (
		<Card className="mx-auto w-full max-w-xl">
			<CardHeader>
				<CardTitle>
					{run.status === 'QUEUED'
						? 'Расчёт в очереди'
						: 'Анализируем варианты'}
				</CardTitle>
				<CardDescription>
					Запущен {formatDateTime(run.created_at)}. Можно уйти с этой страницы —
					расчёт продолжится, а результат появится в уведомлениях.
				</CardDescription>
			</CardHeader>
			<CardContent>
				<ol
					aria-live="polite"
					className="flex flex-col gap-4"
				>
					{stages.map((stage, index) => {
						const done = index < active
						const current =
							index === active ||
							(index === active + 1 && run.status === 'RUNNING')
						return (
							<li
								key={stage}
								className={cn(
									'flex items-center gap-3 text-sm',
									!done && !current && 'text-subtle-foreground',
								)}
							>
								<span
									className={cn(
										'flex size-7 shrink-0 items-center justify-center rounded-full border',
										done && 'border-positive bg-positive-soft text-positive',
										current && 'border-primary text-primary',
									)}
								>
									{done ? (
										<Check className="size-4" />
									) : current ? (
										<LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" />
									) : (
										<span className="size-1.5 rounded-full bg-current" />
									)}
								</span>
								{stage}
							</li>
						)
					})}
				</ol>
			</CardContent>
			<CardFooter className="gap-2">
				<Button
					asChild
					variant="outline"
				>
					<Link to="/">На главную</Link>
				</Button>
				<Button
					variant="ghost"
					disabled={cancel.isPending}
					onClick={() => cancel.mutate(run.id)}
				>
					Отменить расчёт
				</Button>
			</CardFooter>
		</Card>
	)
}
