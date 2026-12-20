import type { ProfileResponse } from '@/shared/api/contract'
import { DescriptionList } from '@/shared/components/elements/DescriptionList'
import { formatKzt, formatMonths, formatPercent } from '@/shared/finance/format'
import {
	capacityLabels,
	goalLabels,
	instrumentTypeLabels,
	willingnessLabels,
} from '../lib/profile'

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
					label: 'Цель',
					value: profile.goal ? goalLabels[profile.goal].label : 'не указана',
				},
				{
					label: 'Если потеряете часть денег',
					value: profile.loss_capacity
						? capacityLabels[profile.loss_capacity].label
						: 'не указано',
				},
				{
					label: 'При просадке на 15 %',
					value: profile.risk_willingness
						? willingnessLabels[profile.risk_willingness].label
						: 'не указано',
				},
				{
					label: 'Допустимая потеря',
					value: `${formatPercent(profile.max_loss_pct, { fractionDigits: 0 })}, до ${formatKzt(lossKzt)}`,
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
