import type {
	AdminOverviewResponse,
	AdminUserResponse,
} from '@/shared/api/contract'
import { http } from '@/shared/api/http'

export const adminApi = {
	overview: (signal?: AbortSignal) =>
		http.data<AdminOverviewResponse>('/admin/overview', { signal }),
	users: (signal?: AbortSignal) =>
		http.data<AdminUserResponse[]>('/admin/users', { signal }),
}
