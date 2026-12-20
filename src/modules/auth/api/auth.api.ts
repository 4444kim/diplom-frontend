import type {
	AccountResponse,
	CredentialsRequest,
	DeleteAccountRequest,
	SessionResponse,
} from '@/shared/api/contract'
import { http } from '@/shared/api/http'

export const authApi = {
	login: (body: CredentialsRequest) =>
		http.data<SessionResponse>('/auth/login', { method: 'POST', body }),
	register: (body: CredentialsRequest) =>
		http.data<SessionResponse>('/auth/register', { method: 'POST', body }),
	logout: () => http.void('/auth/logout', { method: 'POST' }),
	requestPasswordReset: (email: string) =>
		http.void('/auth/password-reset', { method: 'POST', body: { email } }),
	account: (signal?: AbortSignal) =>
		http.data<AccountResponse>('/me', { signal }),
	exportData: () => http.blob('/me/export'),
	deleteAccount: (body: DeleteAccountRequest) =>
		http.void('/me', { method: 'DELETE', body }),
}
