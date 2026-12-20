import { Link } from '@tanstack/react-router'
import { UserRoundPen } from 'lucide-react'
import { EmptyState } from '@/shared/components/elements/EmptyState'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import { CardSkeleton } from '@/shared/components/elements/Skeletons'
import { formatDate } from '@/shared/finance/format'
import { Button } from '@/shared/components/ui/button'
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from '@/shared/components/ui/card'
import { useCurrentProfile } from '../queries/queries'
import { ProfileSummary } from './ProfileSummary'

export function ParametersOverview() {
	const profile = useCurrentProfile()

	if (profile.isPending) return <CardSkeleton lines={6} />
	if (profile.isError)
		return (
			<ErrorState
				error={profile.error}
				onRetry={() => void profile.refetch()}
			/>
		)
	if (!profile.data)
		return (
			<EmptyState
				icon={UserRoundPen}
				title="Параметры не заполнены"
				action={
					<Button asChild>
						<Link to="/setup">Заполнить</Link>
					</Button>
				}
			/>
		)

	return (
		<Card className="max-w-2xl">
			<CardHeader>
				<CardTitle>Версия {profile.data.version}</CardTitle>
				<CardDescription>
					Сохранена {formatDate(profile.data.created_at)}
				</CardDescription>
			</CardHeader>
			<CardContent>
				<ProfileSummary profile={profile.data} />
			</CardContent>
			<CardFooter className="flex-col gap-2 sm:flex-row">
				<Button
					asChild
					className="w-full sm:w-auto"
				>
					<Link to="/profile/parameters/edit">Изменить</Link>
				</Button>
				<Button
					asChild
					variant="outline"
					className="w-full sm:w-auto"
				>
					<Link to="/analysis">Провести анализ</Link>
				</Button>
			</CardFooter>
		</Card>
	)
}
