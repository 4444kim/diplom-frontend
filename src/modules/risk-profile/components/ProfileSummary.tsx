import type { ProfileResponse } from '@/shared/api/contract'
import { DescriptionList } from '@/shared/components/elements/DescriptionList'
import { formatKzt, formatMonths, formatPercent } from '@/shared/finance/format'
import { instrumentTypeLabels } from '../lib/profile'

export function ProfileSummary({ profile }: { profile: ProfileResponse }) {
	const lossKzt = (Number(profile.investable_kzt) * profile.max_loss_pct) / 100
	return (
		<DescriptionList
			items={[
				{ label: 'Сумма', value: formatKzt(profile.capital_kzt) },
				{ label: 'Резерв', value: formatKzt(profile.reserve_kzt) },
				{
					label: 'Доступно для инвестирования',
					value: formatKzt(profile.investable_kzt),
				},
				{ label: 'Срок', value: formatMonths(profile.horizon_months) },
				{
					label: 'Допустимая потеря',
					value: `${formatPercent(profile.max_loss_pct, { fractionDigits: 0 })} · ${formatKzt(lossKzt)}`,
				},
				{
					label: 'Ориентир доходности',
					value:
						profile.target_annual_pct === null
							? 'не задан'
							: `${formatPercent(profile.target_annual_pct, { fractionDigits: 0 })} годовых`,
				},
				{
					label: 'Инструменты',
					value: profile.instrument_types
						.map((type) => instrumentTypeLabels[type])
						.join(', '),
				},
			]}
		/>
	)
}
