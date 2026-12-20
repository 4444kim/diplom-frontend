import { createRouter } from '@tanstack/react-router'
import { queryClient } from '@/shared/api/queryClient'
import { routeTree } from '@/routeTree.gen'
import { RouteErrorFallback } from './RouteErrorFallback'
import { RoutePending } from './RoutePending'
import './register'

export const router = createRouter({
	routeTree,
	context: { queryClient },
	defaultPendingComponent: RoutePending,
	defaultErrorComponent: RouteErrorFallback,
	defaultPendingMs: 150,
	defaultPreload: 'intent',
	defaultPreloadStaleTime: 0,
	scrollRestoration: true,
})
