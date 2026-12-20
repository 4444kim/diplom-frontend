import {
	Bell,
	BookOpenText,
	LogOut,
	ScrollText,
	ShieldCheck,
	SlidersHorizontal,
} from 'lucide-react'
import { LinkList } from '@/shared/components/elements/LinkList'
import { formatDate } from '@/shared/finance/format'
import { Button } from '@/shared/components/ui/button'
import { Card, CardContent } from '@/shared/components/ui/card'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { useAccount, useLogout } from '@/modules/auth'
import { useCurrentProfile } from '@/modules/risk-profile'

export function ProfileMenu() {
	const account = useAccount()
	const profile = useCurrentProfile()
	const logout = useLogout()

	return (
		<div className="flex flex-col gap-6">
			<Card>
				<CardContent className="flex items-center gap-4">
					<span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-semibold text-primary-foreground">
						{account.data?.email.charAt(0).toUpperCase()}
					</span>
					<div className="flex min-w-0 flex-col">
						{account.data ? (
							<>
								<span className="truncate font-medium">
									{account.data.email}
								</span>
								<span className="text-sm text-muted-foreground">
									С нами с {formatDate(account.data.created_at)}
								</span>
							</>
						) : (
							<Skeleton className="h-10 w-48" />
						)}
					</div>
				</CardContent>
			</Card>
			<LinkList
				items={[
					{
						id: 'parameters',
						link: { to: '/profile/parameters' },
						icon: SlidersHorizontal,
						label: 'Мои параметры',
						description: profile.data
							? `Версия ${profile.data.version} от ${formatDate(profile.data.created_at)}`
							: 'Не заполнены',
					},
					{
						id: 'notifications',
						link: { to: '/profile/notifications' },
						icon: Bell,
						label: 'Уведомления',
					},
					{
						id: 'methodology',
						link: { to: '/profile/methodology' },
						icon: BookOpenText,
						label: 'Данные и методика',
					},
					{
						id: 'privacy',
						link: { to: '/profile/privacy' },
						icon: ShieldCheck,
						label: 'Конфиденциальность',
					},
					{
						id: 'limitations',
						link: { to: '/profile/limitations' },
						icon: ScrollText,
						label: 'Ограничения сервиса',
					},
				]}
			/>
			<Button
				variant="outline"
				size="lg"
				disabled={logout.isPending}
				onClick={() => logout.mutate()}
			>
				<LogOut data-icon="inline-start" />
				Выйти
			</Button>
		</div>
	)
}
