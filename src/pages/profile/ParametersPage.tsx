import { PageHeader } from '@/shared/components/elements/PageHeader'
import { ParametersOverview } from '@/modules/risk-profile'

export function ParametersPage() {
	return (
		<div className="flex flex-col gap-6">
			<PageHeader
				backTo={{ to: '/profile' }}
				title="Мои параметры"
				description="Основа для каждого анализа. Изменения не меняют прошлые расчёты."
			/>
			<ParametersOverview />
		</div>
	)
}
