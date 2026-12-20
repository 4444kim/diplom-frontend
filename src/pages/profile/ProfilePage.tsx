import { PageHeader } from '@/shared/components/elements/PageHeader'
import { ProfileMenu } from '@/modules/account'

export function ProfilePage() {
	return (
		<div className="flex max-w-2xl flex-col gap-6">
			<PageHeader title="Профиль" />
			<ProfileMenu />
		</div>
	)
}
