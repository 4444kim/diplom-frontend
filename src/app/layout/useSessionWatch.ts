import { useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'
import { useSessionStore } from '@/shared/api/session'

export function useSessionWatch() {
	const status = useSessionStore((state) => state.status)
	const navigate = useNavigate()
	useEffect(() => {
		if (status === 'anonymous') void navigate({ to: '/login', replace: true })
	}, [status, navigate])
}
