import { Link } from '@tanstack/react-router'
import type { NavItem } from './navigation'

export function BrandMark({
	home = '/',
	caption,
}: {
	home?: NavItem['to']
	caption: string
}) {
	return (
		<Link
			to={home}
			className="flex items-center gap-2.5 font-semibold"
		>
			<img
				src="/favicon.svg"
				alt=""
				className="size-8"
			/>
			<span className="leading-tight">
				Investment
				<span className="block text-xs font-normal text-muted-foreground">
					{caption}
				</span>
			</span>
		</Link>
	)
}
