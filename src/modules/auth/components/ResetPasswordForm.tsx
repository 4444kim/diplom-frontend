import { zodResolver } from '@hookform/resolvers/zod'
import { MailCheck } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { errorMessage } from '@/shared/api/errors'
import { describedBy, FormField } from '@/shared/components/elements/FormField'
import {
	Alert,
	AlertDescription,
	AlertTitle,
} from '@/shared/components/ui/alert'
import { FieldGroup } from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'
import { usePasswordReset } from '../queries/mutations'
import { resetSchema, type ResetValues } from '../validation/auth.schema'
import { SubmitButton } from '@/shared/components/elements/SubmitButton'

export function ResetPasswordForm() {
	const reset = usePasswordReset()
	const form = useForm<ResetValues>({
		resolver: zodResolver(resetSchema),
		defaultValues: { email: '' },
	})
	const { errors } = form.formState

	if (reset.isSuccess)
		return (
			<Alert variant="positive">
				<MailCheck />
				<AlertTitle>Проверьте почту</AlertTitle>
				<AlertDescription>
					Если аккаунт с таким email существует, мы отправили ссылку для сброса
					пароля. В демо-версии письма не отправляются.
				</AlertDescription>
			</Alert>
		)

	return (
		<form
			noValidate
			onSubmit={form.handleSubmit((values) => reset.mutate(values.email))}
			className="flex flex-col gap-5"
		>
			{reset.isError && (
				<Alert variant="negative">
					<AlertDescription>{errorMessage(reset.error)}</AlertDescription>
				</Alert>
			)}
			<FieldGroup>
				<FormField
					id="email"
					label="Email"
					error={errors.email?.message}
				>
					<Input
						id="email"
						type="email"
						autoComplete="email"
						aria-invalid={Boolean(errors.email)}
						aria-describedby={describedBy('email', errors.email?.message)}
						{...form.register('email', {
							setValueAs: (value: string) => value.trim(),
						})}
					/>
				</FormField>
			</FieldGroup>
			<SubmitButton
				size="lg"
				pending={reset.isPending}
			>
				Отправить ссылку
			</SubmitButton>
		</form>
	)
}
