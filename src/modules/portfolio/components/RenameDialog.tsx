import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { errorMessage } from '@/shared/api/errors'
import { describedBy, FormField } from '@/shared/components/elements/FormField'
import { ResponsiveSheet } from '@/shared/components/elements/ResponsiveSheet'
import { SubmitButton } from '@/shared/components/elements/SubmitButton'
import { Input } from '@/shared/components/ui/input'
import { useRenamePortfolio } from '../queries/mutations'
import { renameSchema, type RenameValues } from '../validation/portfolio.schema'

interface RenameDialogProps {
	portfolioId: string
	name: string
	open: boolean
	onOpenChange: (open: boolean) => void
}

export function RenameDialog({
	portfolioId,
	name,
	open,
	onOpenChange,
}: RenameDialogProps) {
	const rename = useRenamePortfolio(portfolioId)
	const form = useForm<RenameValues>({
		resolver: zodResolver(renameSchema),
		values: { name },
	})
	const error =
		form.formState.errors.name?.message ??
		(rename.isError ? errorMessage(rename.error) : undefined)

	return (
		<ResponsiveSheet
			open={open}
			onOpenChange={onOpenChange}
			title="Переименовать портфель"
		>
			<form
				noValidate
				className="flex flex-col gap-4 pb-2"
				onSubmit={form.handleSubmit((values) =>
					rename.mutate(values.name, { onSuccess: () => onOpenChange(false) }),
				)}
			>
				<FormField
					id="portfolio-name"
					label="Название"
					error={error}
				>
					<Input
						id="portfolio-name"
						autoFocus
						aria-invalid={Boolean(error)}
						aria-describedby={describedBy('portfolio-name', error)}
						{...form.register('name')}
					/>
				</FormField>
				<SubmitButton pending={rename.isPending}>Сохранить</SubmitButton>
			</form>
		</ResponsiveSheet>
	)
}
