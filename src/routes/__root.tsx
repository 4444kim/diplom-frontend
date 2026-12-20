import { createRootRouteWithContext, Outlet } from '@tanstack/react-router'
import { sessionReady, type RouterContext } from '@/app/router/guards'
import { NotFoundPage } from '@/pages/NotFoundPage'

export const Route = createRootRouteWithContext<RouterContext>()({
	beforeLoad: () => sessionReady(),
	component: Outlet,
	notFoundComponent: () => (
		<div className="mx-auto max-w-content p-6">
			<NotFoundPage />
		</div>
	),
})
