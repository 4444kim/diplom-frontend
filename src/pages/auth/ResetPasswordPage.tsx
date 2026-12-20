import { Link } from '@tanstack/react-router'
import { AuthCard, ResetPasswordForm } from '@/modules/auth'

export function ResetPasswordPage() {
	return (
		<AuthCard
			title="Восстановить доступ"
			description="Отправим ссылку для сброса пароля на email."
			footer={
				<Link
					to="/login"
					className="font-medium text-primary hover:underline"
				>
					Вернуться ко входу
				</Link>
			}
		>
			<ResetPasswordForm />
		</AuthCard>
	)
}
