import { Link } from '@tanstack/react-router'
import type { AllocationItemResponse } from '@/shared/api/contract'
import { DescriptionList } from '@/shared/components/elements/DescriptionList'
import { ResponsiveSheet } from '@/shared/components/elements/ResponsiveSheet'
import {
	formatKzt,
	formatPercent,
	formatShare,
	formatUsd,
} from '@/shared/finance/format'
import { Button } from '@/shared/components/ui/button'

interface AssetQuickViewProps {
	item: AllocationItemResponse | null
	runId: string
	onClose: () => void
}

export function AssetQuickView({ item, runId, onClose }: AssetQuickViewProps) {
	return (
		<ResponsiveSheet
			open={Boolean(item)}
			onOpenChange={(open) => !open && onClose()}
			title={item ? `${item.ticker} · ${item.name}` : ''}
			description={
				item
					? [item.type === 'ETF' ? 'ETF' : 'Акция', item.sector]
							.filter(Boolean)
							.join(' · ')
					: undefined
			}
			footer={
				item && (
					<>
						<Button
							asChild
							variant="outline"
						>
							<Link
								to="/analysis/$runId/explanation"
								params={{ runId }}
							>
								Почему такой состав
							</Link>
						</Button>
						<Button asChild>
							<Link
								to="/market/$ticker"
								params={{ ticker: item.ticker }}
							>
								Подробнее об активе
							</Link>
						</Button>
					</>
				)
			}
		>
			{item && (
				<div className="flex flex-col gap-5">
					<p className="rounded-lg bg-secondary p-3 text-sm text-secondary-foreground">
						{item.rationale}
					</p>
					<DescriptionList
						items={[
							{ label: 'Доля в портфеле', value: formatShare(item.weight) },
							{ label: 'Сумма', value: formatKzt(item.amount_kzt) },
							{
								label: 'Цена на дату расчёта',
								value: formatUsd(item.price_usd),
							},
							{
								label: 'Ожидаемая доходность',
								value: formatPercent(item.expected_return_pct, {
									signed: true,
								}),
								hint: 'модельная оценка, годовых',
							},
							{
								label: 'Волатильность',
								value: formatPercent(item.volatility_pct),
							},
							{
								label: 'Вклад в риск портфеля',
								value: formatPercent(item.risk_contribution_pct),
							},
						]}
					/>
				</div>
			)}
		</ResponsiveSheet>
	)
}
