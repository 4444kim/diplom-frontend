import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { DescriptionList } from '@/shared/components/elements/DescriptionList'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import { ResponsiveSheet } from '@/shared/components/elements/ResponsiveSheet'
import { ListSkeleton } from '@/shared/components/elements/Skeletons'
import {
	formatDate,
	formatKzt,
	formatNumber,
	formatShare,
} from '@/shared/finance/format'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { versionSourceLabels } from '../lib/labels'
import { useVersion, useVersions } from '../queries/queries'
import { VersionCompare } from './VersionCompare'

function VersionSheet({
	portfolioId,
	versionId,
	isCurrent,
	onClose,
}: {
	portfolioId: string
	versionId: string | null
	isCurrent: boolean
	onClose: () => void
}) {
	const version = useVersion(versionId)
	const data = version.data
	return (
		<ResponsiveSheet
			open={Boolean(versionId)}
			onOpenChange={(open) => !open && onClose()}
			title={data ? `Версия ${data.version}` : 'Версия'}
			description={
				data
					? `${versionSourceLabels[data.source]} · ${formatDate(data.priced_on)}`
					: undefined
			}
			footer={
				data && (
					<>
						{data.analysis_run_id && (
							<Button
								asChild
								variant="outline"
							>
								<Link
									to="/analysis/$runId"
									params={{ runId: data.analysis_run_id }}
								>
									Открыть исходный анализ
								</Link>
							</Button>
						)}
						{!isCurrent && (
							<Button asChild>
								<Link
									to="/portfolios/$portfolioId/edit"
									params={{ portfolioId }}
									search={{ from: data.id }}
								>
									Восстановить этот состав
								</Link>
							</Button>
						)}
					</>
				)
			}
		>
			{version.isPending ? (
				<Skeleton className="h-48 w-full" />
			) : version.isError ? (
				<ErrorState error={version.error} />
			) : (
				<div className="flex flex-col gap-4">
					{!isCurrent && (
						<p className="text-sm text-muted-foreground">
							Восстановление не отменяет историю: состав откроется в редакторе,
							вы увидите последствия и сохраните его новой версией.
						</p>
					)}
					<DescriptionList
						items={[
							{ label: 'Капитал', value: formatKzt(version.data.capital_kzt) },
							...(Number(version.data.cash_kzt) > 0
								? [
										{
											label: 'Свободные средства',
											value: formatKzt(version.data.cash_kzt),
										},
									]
								: []),
							...(version.data.reason
								? [{ label: 'Причина изменения', value: version.data.reason }]
								: []),
							{
								label: 'Курс USD/KZT',
								value: formatNumber(version.data.usd_kzt),
							},
						]}
					/>
					<ul className="flex flex-col divide-y text-sm">
						{version.data.positions.map((position) => (
							<li
								key={position.ticker}
								className="flex items-center justify-between gap-3 py-2"
							>
								<span className="font-medium">{position.ticker}</span>
								<span className="tabular text-muted-foreground">
									{formatShare(position.weight)}
								</span>
								<span className="tabular">{formatKzt(position.value_kzt)}</span>
							</li>
						))}
					</ul>
				</div>
			)}
		</ResponsiveSheet>
	)
}

export function VersionHistory({
	portfolioId,
	currentVersion,
}: {
	portfolioId: string
	currentVersion: number
}) {
	const versions = useVersions(portfolioId)
	const [selected, setSelected] = useState<string | null>(null)
	const [pair, setPair] = useState<[string, string] | null>(null)

	if (versions.isPending) return <ListSkeleton rows={2} />
	if (versions.isError)
		return (
			<ErrorState
				error={versions.error}
				onRetry={() => void versions.refetch()}
			/>
		)

	const list = versions.data
	const current =
		list.find((version) => version.version === currentVersion) ?? list[0]
	const previous = list.find((version) => version.id !== current?.id)
	const [leftId, rightId] = pair ?? [previous?.id ?? '', current?.id ?? '']

	return (
		<div className="flex flex-col gap-4">
			<ol className="flex flex-col divide-y overflow-hidden rounded-lg border bg-card">
				{versions.data.map((version) => (
					<li key={version.id}>
						<button
							type="button"
							onClick={() => setSelected(version.id)}
							className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted"
						>
							<span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-medium text-secondary-foreground">
								{version.version}
							</span>
							<span className="flex min-w-0 flex-1 flex-col">
								<span className="flex items-center gap-2 font-medium">
									{versionSourceLabels[version.source]}
									{version.version === currentVersion && (
										<Badge variant="info">Текущая</Badge>
									)}
									{version.within_limits === false && (
										<Badge variant="warning">вне допустимой потери</Badge>
									)}
								</span>
								<span className="text-sm text-muted-foreground">
									{formatDate(version.priced_on)} · {version.positions_count}{' '}
									поз. · {formatKzt(version.capital_kzt)}
								</span>
							</span>
							<ChevronRight
								aria-hidden
								className="size-4 text-subtle-foreground"
							/>
						</button>
					</li>
				))}
			</ol>
			{previous && current && (
				<VersionCompare
					portfolioId={portfolioId}
					versions={list}
					leftId={leftId}
					rightId={rightId}
					currentId={current.id}
					onChange={(left, right) => setPair([left, right])}
				/>
			)}
			<VersionSheet
				portfolioId={portfolioId}
				versionId={selected}
				isCurrent={selected === current?.id}
				onClose={() => setSelected(null)}
			/>
		</div>
	)
}
