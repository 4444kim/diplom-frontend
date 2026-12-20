import type { RunParamsResponse } from '@/shared/api/contract'
import { DescriptionList } from '@/shared/components/elements/DescriptionList'
import { formatKzt, formatMonths, formatPercent } from '@/shared/finance/format'

export function RunParams({ params }: { params: RunParamsResponse }) {
	const lossKzt = (Number(params.capital_kzt) * params.max_loss_pct) / 100
	return (
		<DescriptionList
			items={[
				{ label: 'Сумма', value: formatKzt(params.capital_kzt) },
				{ label: 'Срок', value: formatMonths(params.horizon_months) },
				{
					label: 'Допустимая потеря',
					value: `${formatPercent(params.max_loss_pct, { fractionDigits: 0 })} · ${formatKzt(lossKzt)}`,
				},
				{
					label: 'Ориентир доходности',
					value:
						params.target_annual_pct === null
							? 'не задан'
							: `${formatPercent(params.target_annual_pct, { fractionDigits: 0 })} годовых`,
				},
				...(params.include_tickers.length
					? [
							{
								label: 'Добавленные тикеры',
								value: params.include_tickers.join(', '),
							},
						]
					: []),
			]}
		/>
	)
}
