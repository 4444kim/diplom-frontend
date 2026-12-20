import type { DailyBriefResponse, HomeResponse } from '@/shared/api/contract'
import { http } from '@/shared/api/http'

export const homeApi = {
	overview: (signal?: AbortSignal) =>
		http.data<HomeResponse>('/home', { signal }),
	brief: (signal?: AbortSignal) =>
		http.data<DailyBriefResponse>('/daily-brief', { signal }),
}
