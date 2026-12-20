import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { errorMessage, isApiError } from '@/shared/api/errors'
import { describedBy, FormField } from '@/shared/components/elements/FormField'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { FieldGroup } from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'
import { useRegister } from '../queries/mutations'
import { registerSchema, type LoginValues } from '../validation/auth.schema'
import { PasswordInput } from './elements/PasswordInput'
import { SubmitButton } from '@/shared/components/elements/SubmitButton'

const PASSWORD_HINT = 'От 8 символов, буквы и цифры'

export function RegisterForm() {
	const register = useRegister()
	const form = useForm<LoginValues>({
		resolver: zodResolver(registerSchema),
		defaultValues: { email: '', password: '' },
	})
	const { errors } = form.formState
	const fieldError = isApiError(register.error)
		? register.error.fieldPath
		: null
	const emailError =
		errors.email?.message ??
		(fieldError === 'email' ? errorMessage(register.error) : undefined)

	return (
		<form
			noValidate
			onSubmit={form.handleSubmit((values) => register.mutate(values))}
			className="flex flex-col gap-5"
		>
			{register.isError && !fieldError && (
				<Alert variant="negative">
					<AlertDescription>{errorMessage(register.error)}</AlertDescription>
				</Alert>
			)}
			<FieldGroup>
				<FormField
					id="email"
					label="Email"
					error={emailError}
				>
					<Input
						id="email"
						type="email"
						autoComplete="email"
						aria-invalid={Boolean(emailError)}
						aria-describedby={describedBy('email', emailError)}
						{...form.register('email', {
							setValueAs: (value: string) => value.trim(),
						})}
					/>
				</FormField>
				<FormField
					id="password"
					label="Пароль"
					description={PASSWORD_HINT}
					error={errors.password?.message}
				>
					<PasswordInput
						id="password"
						autoComplete="new-password"
						aria-invalid={Boolean(errors.password)}
						aria-describedby={describedBy(
							'password',
							errors.password?.message,
							PASSWORD_HINT,
						)}
						{...form.register('password')}
					/>
				</FormField>
			</FieldGroup>
			<SubmitButton
				size="lg"
				pending={register.isPending}
			>
				Создать аккаунт
			</SubmitButton>
		</form>
	)
}
