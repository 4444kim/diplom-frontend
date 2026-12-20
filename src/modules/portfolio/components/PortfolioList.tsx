import { FolderInput, FolderOpen } from 'lucide-react'
import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { EmptyState } from '@/shared/components/elements/EmptyState'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import { Segmented } from '@/shared/components/elements/Segmented'
import { CardSkeleton } from '@/shared/components/elements/Skeletons'
import { Button } from '@/shared/components/ui/button'
import type { PortfolioStatusFilter } from '../lib/periods'
import { usePortfolios } from '../queries/queries'
import { PortfolioCard } from './elements/PortfolioCard'

const tabs = [
	{ value: 'ACTIVE', label: 'Активные' },
	{ value: 'ARCHIVED', label: 'Архив' },
] as const

export function PortfolioList() {
	const [status, setStatus] = useState<PortfolioStatusFilter>('ACTIVE')
	const portfolios = usePortfolios(status)
	const items = portfolios.data ?? []

	return (
		<div className="flex flex-col gap-4">
			<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
				<Segmented
					label="Статус портфелей"
					value={status}
					options={tabs}
					onChange={setStatus}
				/>
				<Button
					asChild
					variant="outline"
				>
					<Link to="/portfolios/holdings">
						<FolderInput data-icon="inline-start" />
						Добавить свои активы
					</Link>
				</Button>
			</div>
			{portfolios.isPending ? (
				<div className="grid gap-3 md:grid-cols-2">
					<CardSkeleton />
					<CardSkeleton />
				</div>
			) : portfolios.isError ? (
				<ErrorState
					error={portfolios.error}
					onRetry={() => void portfolios.refetch()}
				/>
			) : items.length === 0 ? (
				<EmptyState
					icon={FolderOpen}
					title={status === 'ACTIVE' ? 'Портфелей пока нет' : 'Архив пуст'}
					description={
						status === 'ACTIVE'
							? 'Проведите анализ и сохраните результат как виртуальный портфель — без реальных денег и сделок.'
							: 'Сюда попадают портфели, которые вы перенесли в архив.'
					}
					action={
						status === 'ACTIVE' && (
							<Button asChild>
								<Link to="/analysis">Сформировать сценарий</Link>
							</Button>
						)
					}
				/>
			) : (
				<ul className="grid gap-3 md:grid-cols-2">
					{items.map((portfolio) => (
						<PortfolioCard
							key={portfolio.id}
							portfolio={portfolio}
						/>
					))}
				</ul>
			)}
		</div>
	)
}
