import type {
	CreateProfileRequest,
	ProfileResponse,
} from '@/shared/api/contract'
import { http } from '@/shared/api/http'

export const profileApi = {
	current: (signal?: AbortSignal) =>
		http.data<ProfileResponse | null>('/profiles/current', { signal }),
	history: (signal?: AbortSignal) =>
		http.data<ProfileResponse[]>('/profiles', { signal }),
	create: (body: CreateProfileRequest) =>
		http.data<ProfileResponse>('/profiles', { method: 'POST', body }),
}
