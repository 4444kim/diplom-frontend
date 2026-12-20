import { useParams } from '@tanstack/react-router'
import { InstrumentDetail } from '@/modules/market'
import { CheckImpactButton } from '@/modules/portfolio'

export function InstrumentPage() {
	const { ticker } = useParams({ from: '/_app/market/$ticker' })
	const upper = ticker.toUpperCase()
	return (
		<InstrumentDetail
			ticker={upper}
			portfolioAction={<CheckImpactButton ticker={upper} />}
		/>
	)
}
