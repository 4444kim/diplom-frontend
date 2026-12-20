import { adminNavigation } from './navigation'
import { Shell } from './Shell'

export function AdminLayout() {
	return <Shell navigation={adminNavigation} />
}
