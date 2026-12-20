import type {
	DataSourceResponse,
	ModelInfoResponse,
} from '@/shared/api/contract'
import { http } from '@/shared/api/http'

export const methodologyApi = {
	dataSources: (signal?: AbortSignal) =>
		http.data<DataSourceResponse[]>('/data-sources', { signal }),
	modelInfo: (signal?: AbortSignal) =>
		http.data<ModelInfoResponse>('/model-info', { signal }),
}
