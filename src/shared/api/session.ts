import { create } from 'zustand'
import type { SessionResponse, SessionUserResponse } from './contract'

type SessionStatus = 'unknown' | 'authenticated' | 'anonymous'

interface SessionState {
	status: SessionStatus
	accessToken: string | null
	user: SessionUserResponse | null
}

export const useSessionStore = create<SessionState>(() => ({
	status: 'unknown',
	accessToken: null,
	user: null,
}))

export function applySession(session: SessionResponse) {
	useSessionStore.setState({
		status: 'authenticated',
		accessToken: session.access_token,
		user: session.user,
	})
}

export function clearSession() {
	useSessionStore.setState({
		status: 'anonymous',
		accessToken: null,
		user: null,
	})
}

export const getAccessToken = () => useSessionStore.getState().accessToken
