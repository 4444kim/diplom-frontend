import { investorNavigation } from './navigation'
import { Shell } from './Shell'

export function AppLayout() {
	return <Shell navigation={investorNavigation} />
}
