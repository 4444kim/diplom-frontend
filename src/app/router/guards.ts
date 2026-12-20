import type { QueryClient } from '@tanstack/react-query'
import { redirect, type ParsedLocation } from '@tanstack/react-router'
import { refreshSession } from '@/shared/api/http'
import { homeOf } from '@/shared/api/roles'
import { useSessionStore } from '@/shared/api/session'
import { isIntroSeen } from '@/modules/onboarding/light'
import { currentProfileQuery } from '@/modules/risk-profile/light'

export interface RouterContext {
	queryClient: QueryClient
}

interface GuardArgs {
	context: RouterContext
	location: ParsedLocation
}

let sessionRestored: Promise<unknown> | null = null

export function sessionReady() {
	if (useSessionStore.getState().status !== 'unknown') return
	sessionRestored ??= refreshSession()
	return sessionRestored.then(() => undefined)
}

const isAuthenticated = () =>
	useSessionStore.getState().status === 'authenticated'
const currentRole = () => useSessionStore.getState().user?.role

export function requireAuth({ location }: GuardArgs) {
	if (isAuthenticated()) return
	if (!isIntroSeen()) throw redirect({ to: '/welcome' })
	throw redirect({ to: '/login', search: { redirect: location.href } })
}

export function requireGuest({ location }: GuardArgs) {
	if (!isAuthenticated()) return
	const role = currentRole()
	const target = new URLSearchParams(location.searchStr).get('redirect')
	throw redirect({
		href:
			role === 'INVESTOR' && target?.startsWith('/') ? target : homeOf(role),
	})
}

export function requireAdmin(args: GuardArgs) {
	requireAuth(args)
	if (currentRole() !== 'ADMIN') throw redirect({ to: '/' })
}

function requireInvestor(args: GuardArgs) {
	requireAuth(args)
	if (currentRole() === 'ADMIN') throw redirect({ to: '/admin' })
}

export async function requireProfile(args: GuardArgs) {
	requireInvestor(args)
	const profile = await args.context.queryClient.ensureQueryData(
		currentProfileQuery(),
	)
	if (!profile) throw redirect({ to: '/setup' })
}

export async function requireNoProfile(args: GuardArgs) {
	requireInvestor(args)
	const profile = await args.context.queryClient.ensureQueryData(
		currentProfileQuery(),
	)
	if (profile) throw redirect({ to: '/profile/parameters/edit' })
}
