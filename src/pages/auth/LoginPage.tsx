import { Link } from '@tanstack/react-router'
import { AuthCard, LoginForm } from '@/modules/auth'

export function LoginPage() {
	return (
		<AuthCard
			title="Вход"
			description="Продолжите работу с виртуальными портфелями."
			footer={
				<>
					Нет аккаунта?{' '}
					<Link
						to="/register"
						className="font-medium text-primary hover:underline"
					>
						Создать
					</Link>
				</>
			}
		>
			<LoginForm />
		</AuthCard>
	)
}
