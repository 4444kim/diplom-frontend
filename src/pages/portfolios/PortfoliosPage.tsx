import { PageHeader } from '@/shared/components/elements/PageHeader'
import { PortfolioList } from '@/modules/portfolio'

export function PortfoliosPage() {
	return (
		<div className="flex flex-col gap-6">
			<PageHeader
				title="Портфели"
				description="Виртуальные портфели на реальных котировках."
			/>
			<PortfolioList />
		</div>
	)
}
