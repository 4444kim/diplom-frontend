import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useRouter, useSearch } from '@tanstack/react-router'
import type {
	CredentialsRequest,
	DeleteAccountRequest,
	SessionResponse,
} from '@/shared/api/contract'
import { errorMessage } from '@/shared/api/errors'
import { homeOf } from '@/shared/api/roles'
import { applySession, clearSession } from '@/shared/api/session'
import { authApi } from '../api/auth.api'

function useSignIn(
	request: (body: CredentialsRequest) => ReturnType<typeof authApi.login>,
	target: (session: SessionResponse) => string,
) {
	const queryClient = useQueryClient()
	const router = useRouter()
	return useMutation({
		mutationFn: request,
		onSuccess: (session) => {
			queryClient.clear()
			applySession(session)
			void router.navigate({ href: target(session), replace: true })
		},
	})
}

export function useLogin() {
	const { redirect } = useSearch({ strict: false })
	return useSignIn(authApi.login, (session) =>
		session.user.role === 'INVESTOR' && redirect
			? redirect
			: homeOf(session.user.role),
	)
}

export const useRegister = () => useSignIn(authApi.register, () => '/setup')

export function useLogout() {
	const queryClient = useQueryClient()
	return useMutation({
		mutationFn: authApi.logout,
		onSettled: () => {
			clearSession()
			queryClient.clear()
		},
	})
}

export const usePasswordReset = () =>
	useMutation({ mutationFn: authApi.requestPasswordReset })

export function useExportData() {
	return useMutation({
		mutationFn: authApi.exportData,
		onSuccess: (blob) => {
			const url = URL.createObjectURL(blob)
			const link = document.createElement('a')
			link.href = url
			link.download = 'investment-dss-export.json'
			link.click()
			URL.revokeObjectURL(url)
			toast.success('Файл с данными скачан')
		},
		onError: (error) => toast.error(errorMessage(error)),
	})
}

export function useDeleteAccount() {
	const queryClient = useQueryClient()
	return useMutation({
		mutationFn: (body: DeleteAccountRequest) => authApi.deleteAccount(body),
		onSuccess: () => {
			clearSession()
			queryClient.clear()
			toast.success('Аккаунт и данные удалены')
		},
	})
}
