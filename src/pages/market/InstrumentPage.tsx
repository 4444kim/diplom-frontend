import { useParams } from '@tanstack/react-router'
import { InstrumentDetail } from '@/modules/market'

export function InstrumentPage() {
	const { ticker } = useParams({ from: '/_app/market/$ticker' })
	return <InstrumentDetail ticker={ticker.toUpperCase()} />
}
