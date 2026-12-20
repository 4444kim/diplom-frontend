import { Link } from '@tanstack/react-router'
import { AuthCard, RegisterForm } from '@/modules/auth'

export function RegisterPage() {
	return (
		<AuthCard
			title="Создать аккаунт"
			description="Нужен только email. Деньги в сервисе виртуальные."
			footer={
				<>
					Уже есть аккаунт?{' '}
					<Link
						to="/login"
						className="font-medium text-primary hover:underline"
					>
						Войти
					</Link>
				</>
			}
		>
			<RegisterForm />
		</AuthCard>
	)
}
