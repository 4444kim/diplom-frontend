import { zodResolver } from '@hookform/resolvers/zod'
import { Download } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { errorMessage } from '@/shared/api/errors'
import { describedBy, FormField } from '@/shared/components/elements/FormField'
import { ResponsiveSheet } from '@/shared/components/elements/ResponsiveSheet'
import { SubmitButton } from '@/shared/components/elements/SubmitButton'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from '@/shared/components/ui/card'
import { Input } from '@/shared/components/ui/input'
import {
	DELETE_CONFIRMATION,
	deleteAccountSchema,
	PasswordInput,
	useDeleteAccount,
	useExportData,
	type DeleteAccountValues,
} from '@/modules/auth'

const categories = [
	'Email и дата регистрации',
	'Инвестиционные параметры и их версии',
	'История анализов и сохранённые портфели',
	'Избранные инструменты и настройки уведомлений',
]

function DeleteAccountSheet({
	open,
	onOpenChange,
}: {
	open: boolean
	onOpenChange: (open: boolean) => void
}) {
	const remove = useDeleteAccount()
	const form = useForm<DeleteAccountValues>({
		resolver: zodResolver(deleteAccountSchema),
		defaultValues: {
			password: '',
			confirmation: '' as DeleteAccountValues['confirmation'],
		},
	})
	const { errors } = form.formState

	return (
		<ResponsiveSheet
			open={open}
			onOpenChange={onOpenChange}
			title="Удалить аккаунт"
			description="Аккаунт и все данные будут удалены без возможности восстановления."
		>
			<form
				noValidate
				className="flex flex-col gap-4 pb-2"
				onSubmit={form.handleSubmit((values) => remove.mutate(values))}
			>
				{remove.isError && (
					<Alert variant="negative">
						<AlertDescription>{errorMessage(remove.error)}</AlertDescription>
					</Alert>
				)}
				<FormField
					id="delete-password"
					label="Пароль"
					error={errors.password?.message}
				>
					<PasswordInput
						id="delete-password"
						autoComplete="current-password"
						aria-invalid={Boolean(errors.password)}
						aria-describedby={describedBy(
							'delete-password',
							errors.password?.message,
						)}
						{...form.register('password')}
					/>
				</FormField>
				<FormField
					id="delete-confirmation"
					label={`Введите «${DELETE_CONFIRMATION}»`}
					error={errors.confirmation?.message}
				>
					<Input
						id="delete-confirmation"
						autoComplete="off"
						aria-invalid={Boolean(errors.confirmation)}
						aria-describedby={describedBy(
							'delete-confirmation',
							errors.confirmation?.message,
						)}
						{...form.register('confirmation')}
					/>
				</FormField>
				<SubmitButton
					variant="destructive"
					pending={remove.isPending}
				>
					Удалить навсегда
				</SubmitButton>
			</form>
		</ResponsiveSheet>
	)
}

export function PrivacyView() {
	const exportData = useExportData()
	const [deleteOpen, setDeleteOpen] = useState(false)

	return (
		<div className="flex flex-col gap-6">
			<Card>
				<CardHeader>
					<CardTitle>Какие данные мы храним</CardTitle>
				</CardHeader>
				<CardContent>
					<ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm">
						{categories.map((item) => (
							<li key={item}>{item}</li>
						))}
					</ul>
				</CardContent>
			</Card>
			<Card>
				<CardHeader>
					<CardTitle>Экспорт данных</CardTitle>
					<CardDescription>Все ваши данные одним JSON-файлом.</CardDescription>
				</CardHeader>
				<CardFooter>
					<Button
						variant="outline"
						disabled={exportData.isPending}
						onClick={() => exportData.mutate()}
					>
						<Download data-icon="inline-start" />
						Скачать данные
					</Button>
				</CardFooter>
			</Card>
			<Card>
				<CardHeader>
					<CardTitle>Удаление аккаунта</CardTitle>
					<CardDescription>
						Удалятся параметры, анализы, портфели и уведомления.
					</CardDescription>
				</CardHeader>
				<CardFooter>
					<Button
						variant="destructive"
						onClick={() => setDeleteOpen(true)}
					>
						Удалить аккаунт
					</Button>
				</CardFooter>
			</Card>
			<DeleteAccountSheet
				open={deleteOpen}
				onOpenChange={setDeleteOpen}
			/>
		</div>
	)
}
