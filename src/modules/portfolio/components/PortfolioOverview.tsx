import {
	Archive,
	Ellipsis,
	Pencil,
	RefreshCw,
	SearchX,
	SlidersHorizontal,
	Sparkles,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { isApiError } from '@/shared/api/errors'
import { EmptyState } from '@/shared/components/elements/EmptyState'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import { PageHeader } from '@/shared/components/elements/PageHeader'
import { PageSkeleton } from '@/shared/components/elements/Skeletons'
import { ConfirmDialog } from '@/shared/components/elements/ConfirmDialog'
import { Change } from '@/shared/finance/Change'
import { DataStamp } from '@/shared/finance/DataStamp'
import { Money } from '@/shared/finance/Money'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'
import {
	Tabs,
	TabsContent,
	TabsList,
	TabsTrigger,
} from '@/shared/components/ui/tabs'
import { useArchivePortfolio } from '../queries/mutations'
import { portfolioTabs, type PortfolioTab } from '../search'
import { usePortfolio } from '../queries/queries'
import { AttributionCard } from './AttributionCard'
import { DiversificationPanel } from './DiversificationPanel'
import { PositionsTable } from './PositionsTable'
import { RenameDialog } from './RenameDialog'
import { ResultPanel } from './ResultPanel'
import { RiskPanel } from './RiskPanel'
import { ValuationCard } from './ValuationCard'
import { VersionHistory } from './VersionHistory'

const tabs: { value: PortfolioTab; label: string }[] = [
	{ value: 'overview', label: 'Обзор' },
	{ value: 'positions', label: 'Позиции' },
	{ value: 'risk', label: 'Риск' },
	{ value: 'diversification', label: 'Диверсификация' },
	{ value: 'result', label: 'Результат' },
	{ value: 'history', label: 'История' },
]

export function PortfolioOverview({ portfolioId }: { portfolioId: string }) {
	const portfolio = usePortfolio(portfolioId)
	const archive = useArchivePortfolio(portfolioId)
	const search = useSearch({ from: '/_app/portfolios/$portfolioId/' })
	const navigate = useNavigate({ from: '/portfolios/$portfolioId/' })
	const [renameOpen, setRenameOpen] = useState(false)
	const [archiveOpen, setArchiveOpen] = useState(false)
	const tab = search.tab ?? 'overview'

	if (portfolio.isPending) return <PageSkeleton />
	if (portfolio.isError)
		return isApiError(portfolio.error) && portfolio.error.status === 404 ? (
			<EmptyState
				icon={SearchX}
				title="Портфель не найден"
				action={
					<Button asChild>
						<Link to="/portfolios">К списку портфелей</Link>
					</Button>
				}
			/>
		) : (
			<ErrorState
				error={portfolio.error}
				onRetry={() => void portfolio.refetch()}
			/>
		)

	const data = portfolio.data
	const archived = data.status === 'ARCHIVED'
	const capital = Number(data.valuation.value_kzt)

	return (
		<div className="flex flex-col gap-6">
			<PageHeader
				backTo={{ to: '/portfolios' }}
				title={data.name}
				description={`Виртуальный портфель · версия ${data.version}`}
				actions={
					archived ? (
						<Badge variant="neutral">Архив</Badge>
					) : (
						<div className="flex items-center gap-2">
							<Button asChild>
								<Link
									to="/portfolios/$portfolioId/edit"
									params={{ portfolioId }}
								>
									<SlidersHorizontal />
									<span className="sr-only sm:not-sr-only">
										Изменить состав
									</span>
								</Link>
							</Button>
							<DropdownMenu>
								<DropdownMenuTrigger asChild>
									<Button
										variant="outline"
										size="icon"
										aria-label="Действия с портфелем"
									>
										<Ellipsis />
									</Button>
								</DropdownMenuTrigger>
								<DropdownMenuContent align="end">
									<DropdownMenuGroup>
										<DropdownMenuItem asChild>
											<Link
												to="/portfolios/$portfolioId/optimize"
												params={{ portfolioId }}
											>
												<Sparkles />
												Оптимизировать
											</Link>
										</DropdownMenuItem>
										<DropdownMenuItem asChild>
											<Link
												to="/analysis"
												search={{ portfolio: portfolioId }}
											>
												<RefreshCw />
												Пересмотреть анализом
											</Link>
										</DropdownMenuItem>
										<DropdownMenuItem onSelect={() => setRenameOpen(true)}>
											<Pencil />
											Переименовать
										</DropdownMenuItem>
									</DropdownMenuGroup>
									<DropdownMenuSeparator />
									<DropdownMenuGroup>
										<DropdownMenuItem onSelect={() => setArchiveOpen(true)}>
											<Archive />В архив
										</DropdownMenuItem>
									</DropdownMenuGroup>
								</DropdownMenuContent>
							</DropdownMenu>
						</div>
					)
				}
			/>

			<section className="flex flex-col gap-1">
				<Money
					value={data.valuation.value_kzt}
					className="text-figure font-semibold"
				/>
				<div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
					<span>
						<Change
							amountKzt={data.valuation.pnl_kzt}
							percent={data.valuation.pnl_pct}
						/>{' '}
						всего
					</span>
					<span>
						<Change percent={data.valuation.day_change_pct} /> за день
					</span>
				</div>
				<DataStamp
					asOf={data.valuation.as_of}
					label="Оценка по ценам на"
					isTest={data.is_test}
				/>
			</section>

			<Tabs
				value={tab}
				onValueChange={(value) => {
					const next = portfolioTabs.find((item) => item === value)
					void navigate({
						search: { tab: next === 'overview' ? undefined : next },
						replace: true,
						resetScroll: false,
					})
				}}
			>
				<TabsList
					variant="line"
					className="h-auto w-full justify-start gap-4 overflow-x-auto border-b pb-1"
				>
					{tabs.map((item) => (
						<TabsTrigger
							key={item.value}
							value={item.value}
							className="h-10 flex-none px-1"
						>
							{item.label}
						</TabsTrigger>
					))}
				</TabsList>
				<TabsContent
					value="overview"
					className="mt-4 flex flex-col gap-6"
				>
					<ValuationCard portfolioId={portfolioId} />
					<AttributionCard portfolioId={portfolioId} />
				</TabsContent>
				<TabsContent
					value="positions"
					className="mt-4"
				>
					<div className="flex flex-col gap-3">
						{!archived && (
							<div className="flex flex-wrap items-center justify-between gap-2">
								<p className="text-sm text-muted-foreground">
									Изменения сначала оцениваются, а сохраняются отдельной
									версией.
								</p>
								<Button
									variant="outline"
									size="sm"
									asChild
								>
									<Link
										to="/portfolios/$portfolioId/edit"
										params={{ portfolioId }}
									>
										<SlidersHorizontal />
										Добавить, убрать или изменить долю
									</Link>
								</Button>
							</div>
						)}
						<PositionsTable positions={data.positions} />
						{Number(data.cash_kzt) > 0 && (
							<p className="flex justify-between rounded-lg border bg-card px-4 py-3 text-sm">
								<span>Свободные средства</span>
								<Money value={data.cash_kzt} />
							</p>
						)}
					</div>
				</TabsContent>
				<TabsContent
					value="risk"
					className="mt-4"
				>
					<RiskPanel
						portfolioId={portfolioId}
						capitalKzt={capital}
						readOnly={archived}
					/>
				</TabsContent>
				<TabsContent
					value="diversification"
					className="mt-4"
				>
					<DiversificationPanel portfolioId={portfolioId} />
				</TabsContent>
				<TabsContent
					value="result"
					className="mt-4"
				>
					<ResultPanel
						portfolioId={portfolioId}
						readOnly={archived}
					/>
				</TabsContent>
				<TabsContent
					value="history"
					className="mt-4"
				>
					<VersionHistory
						portfolioId={portfolioId}
						currentVersion={data.version}
					/>
				</TabsContent>
			</Tabs>

			<RenameDialog
				portfolioId={portfolioId}
				name={data.name}
				open={renameOpen}
				onOpenChange={setRenameOpen}
			/>
			<ConfirmDialog
				open={archiveOpen}
				onOpenChange={setArchiveOpen}
				title="Перенести в архив?"
				description="Портфель перестанет обновляться в списке активных, но история и версии сохранятся."
				confirmLabel="В архив"
				pending={archive.isPending}
				onConfirm={() => archive.mutate()}
			/>
		</div>
	)
}
