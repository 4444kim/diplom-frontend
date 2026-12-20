import { LogOut } from 'lucide-react'
import { formatDate } from '@/shared/finance/format'
import { Button } from '@/shared/components/ui/button'
import { Card, CardContent } from '@/shared/components/ui/card'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { useAccount, useLogout } from '@/modules/auth'

export function AdminAccount() {
	const account = useAccount()
	const logout = useLogout()
	return (
		<div className="flex max-w-xl flex-col gap-6">
			<Card>
				<CardContent className="flex flex-col gap-1">
					{account.data ? (
						<>
							<span className="font-medium">{account.data.email}</span>
							<span className="text-sm text-muted-foreground">
								Администратор · с {formatDate(account.data.created_at)}
							</span>
						</>
					) : (
						<Skeleton className="h-10 w-56" />
					)}
				</CardContent>
			</Card>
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
