import { ErrorState } from '@/shared/components/elements/ErrorState'
import { CardSkeleton } from '@/shared/components/elements/Skeletons'
import { Card, CardContent } from '@/shared/components/ui/card'
import {
	Field,
	FieldContent,
	FieldDescription,
	FieldLabel,
} from '@/shared/components/ui/field'
import { Switch } from '@/shared/components/ui/switch'
import { categoryMeta } from '../lib/categories'
import { useUpdateSetting } from '../queries/mutations'
import { useNotificationSettings } from '../queries/queries'

export function NotificationSettings() {
	const settings = useNotificationSettings()
	const update = useUpdateSetting()

	if (settings.isPending) return <CardSkeleton />
	if (settings.isError)
		return (
			<ErrorState
				error={settings.error}
				onRetry={() => void settings.refetch()}
			/>
		)

	return (
		<Card>
			<CardContent className="flex flex-col divide-y">
				{settings.data.map((setting) => {
					const meta = categoryMeta[setting.category]
					const id = `notify-${setting.category}`
					return (
						<Field
							key={setting.category}
							orientation="horizontal"
							className="py-4 first:pt-0 last:pb-0"
						>
							<FieldContent>
								<FieldLabel htmlFor={id}>{meta.label}</FieldLabel>
								<FieldDescription>{meta.description}</FieldDescription>
							</FieldContent>
							<Switch
								id={id}
								checked={setting.enabled}
								onCheckedChange={(enabled) =>
									update.mutate({ category: setting.category, enabled })
								}
							/>
						</Field>
					)
				})}
			</CardContent>
		</Card>
	)
}
