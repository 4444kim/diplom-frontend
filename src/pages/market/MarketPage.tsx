import { PageHeader } from '@/shared/components/elements/PageHeader'
import { MarketBrowser } from '@/modules/market'

export function MarketPage() {
	return (
		<div className="flex flex-col gap-6">
			<PageHeader
				title="Рынок"
				description="Акции и ETF США. Избранное — не покупка и не портфель."
			/>
			<MarketBrowser />
		</div>
	)
}
