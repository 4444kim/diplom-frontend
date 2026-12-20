import { AlertsButton } from './AlertsButton'
import { BrandMark } from './BrandMark'
import type { Navigation } from './navigation'

export function MobileHeader({ navigation }: { navigation: Navigation }) {
	return (
		<header
			data-print-hidden
			className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-background/95 px-4 backdrop-blur md:hidden"
		>
			<BrandMark
				home={navigation.items[0]?.to}
				caption={navigation.caption}
			/>
			{navigation.withAlerts && <AlertsButton />}
		</header>
	)
}
