import type {
	AlertResponse,
	ImportResponse,
	MetricsResponse,
	NotificationSettingResponse,
	ObservationResponse,
	OptimizationResponse,
	ProfileResponse,
	ReportResponse,
	RunResponse,
	VersionSummaryResponse,
} from '@/shared/api/contract'

export interface UserRecord {
	id: string
	login: string
	email: string
	password: string
	role: 'INVESTOR' | 'ADMIN'
	created_at: string
}

export interface ProfileRecord extends ProfileResponse {
	user_id: string
}

export interface RunRecord extends Omit<
	RunResponse,
	'status' | 'portfolio_id'
> {
	user_id: string
	final_status: RunResponse['status']
	cancelled: boolean
	finishes_at: string
}

export interface VersionPosition {
	ticker: string
	weight: number
	quantity: number
	entry_price_usd: number
}

export interface VersionRecord extends Omit<
	VersionSummaryResponse,
	'positions_count'
> {
	positions: VersionPosition[]
	metrics: MetricsResponse | null
}

export interface ObservationRecord extends Pick<
	ObservationResponse,
	'status' | 'started_on' | 'horizon_months' | 'completed_on'
> {
	start_value_kzt: number | null
	end_value_kzt: number | null
}

export interface PortfolioRecord {
	id: string
	user_id: string
	name: string
	status: 'ACTIVE' | 'ARCHIVED'
	created_at: string
	archived_at: string | null
	origin_analysis_run_id: string | null
	observation: ObservationRecord
}

export interface OptimizationRecord extends Omit<
	OptimizationResponse,
	'status' | 'is_current'
> {
	user_id: string
	final_status: OptimizationResponse['status']
	finishes_at: string
}

export interface AlertRecord extends AlertResponse {
	user_id: string
}

export interface ReportRecord extends ReportResponse {
	user_id: string
}

export interface ImportRecord extends ImportResponse {
	user_id: string
}

export interface MockDb {
	version: number
	users: UserRecord[]
	refresh: Record<string, string>
	access: Record<string, { user_id: string; expires_at: number }>
	profiles: ProfileRecord[]
	watchlist: Record<string, string[]>
	runs: RunRecord[]
	portfolios: PortfolioRecord[]
	versions: VersionRecord[]
	optimizations: OptimizationRecord[]
	alerts: AlertRecord[]
	settings: Record<string, NotificationSettingResponse[]>
	reports: ReportRecord[]
	imports: ImportRecord[]
	idempotency: Record<string, unknown>
}
