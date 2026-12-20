import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link } from '@tanstack/react-router'
import { DEMO_ACCOUNTS, type DemoAccount } from '@/shared/config/demo'
import { errorMessage } from '@/shared/api/errors'
import { describedBy, FormField } from '@/shared/components/elements/FormField'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { FieldGroup } from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'
import { useLogin } from '../queries/mutations'
import { loginSchema, type LoginValues } from '../validation/auth.schema'
import { PasswordInput } from './elements/PasswordInput'
import { SubmitButton } from '@/shared/components/elements/SubmitButton'

export function LoginForm() {
	const login = useLogin()
	const form = useForm<LoginValues>({
		resolver: zodResolver(loginSchema),
		defaultValues: { email: '', password: '' },
	})
	const { errors } = form.formState

	const fillDemo = (account: DemoAccount) => {
		form.setValue('email', account.login, { shouldValidate: true })
		form.setValue('password', account.password, { shouldValidate: true })
	}

	return (
		<form
			noValidate
			onSubmit={form.handleSubmit((values) => login.mutate(values))}
			className="flex flex-col gap-5"
		>
			{login.isError && (
				<Alert variant="negative">
					<AlertDescription>{errorMessage(login.error)}</AlertDescription>
				</Alert>
			)}
			<FieldGroup>
				<FormField
					id="email"
					label="Email или логин"
					error={errors.email?.message}
				>
					<Input
						id="email"
						type="text"
						autoCapitalize="none"
						autoComplete="username"
						aria-invalid={Boolean(errors.email)}
						aria-describedby={describedBy('email', errors.email?.message)}
						{...form.register('email', {
							setValueAs: (value: string) => value.trim(),
						})}
					/>
				</FormField>
				<FormField
					id="password"
					label={
						<span className="flex w-full items-center justify-between">
							Пароль
							<Link
								to="/reset-password"
								className="text-sm font-normal text-primary hover:underline"
							>
								Забыли пароль?
							</Link>
						</span>
					}
					error={errors.password?.message}
				>
					<PasswordInput
						id="password"
						autoComplete="current-password"
						aria-invalid={Boolean(errors.password)}
						aria-describedby={describedBy('password', errors.password?.message)}
						{...form.register('password', {
							setValueAs: (value: string) => value.trim(),
						})}
					/>
				</FormField>
			</FieldGroup>
			<SubmitButton
				size="lg"
				pending={login.isPending}
			>
				Войти
			</SubmitButton>
			<div className="flex flex-col gap-3 rounded-lg bg-secondary p-4 text-sm">
				<p className="text-secondary-foreground">
					Демо-доступ, данные тестовые:
				</p>
				<ul className="flex flex-col gap-2">
					{DEMO_ACCOUNTS.map((account) => (
						<li
							key={account.login}
							className="flex items-center justify-between gap-3"
						>
							<span className="flex flex-col">
								<span className="font-medium">{account.label}</span>
								<span className="tabular text-muted-foreground">
									{account.login} / {account.password}
								</span>
							</span>
							<Button
								type="button"
								variant="outline"
								size="sm"
								onClick={() => fillDemo(account)}
							>
								Подставить
							</Button>
						</li>
					))}
				</ul>
			</div>
		</form>
	)
}
