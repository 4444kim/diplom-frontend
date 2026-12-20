import type { SessionUserResponse } from './contract'

export type Role = SessionUserResponse['role']

export const homeOf = (role: Role | undefined) =>
	role === 'ADMIN' ? '/admin' : '/'
