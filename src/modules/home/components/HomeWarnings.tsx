import { Link, type LinkOptions } from '@tanstack/react-router'
import {
	ChevronRight,
	CircleAlert,
	Info,
	TriangleAlert,
	type LucideIcon,
} from 'lucide-react'
import type { HomeWarningResponse } from '@/shared/api/contract'
import { cn } from '@/shared/lib/cn'

const severityMeta: Record<
	HomeWarningResponse['severity'],
	{ icon: LucideIcon; tone: string; label: string }
> = {
	CRITICAL: { icon: CircleAlert, tone: 'text-negative', label: 'Важно' },
	WARNING: { icon: TriangleAlert, tone: 'text-warning', label: 'Внимание' },
	INFO: { icon: Info, tone: 'text-deposit', label: 'К сведению' },
}

function linkOf(warning: HomeWarningResponse): LinkOptions {
	const { target } = warning
	if (target.kind === 'PORTFOLIO' && target.portfolio_id)
		return {
			to: '/portfolios/$portfolioId',
			params: { portfolioId: target.portfolio_id },
			search: { tab: target.tab ?? 'overview' },
		}
	if (target.kind === 'RUN' && target.run_id)
		return { to: '/analysis/$runId', params: { runId: target.run_id } }
	return { to: '/profile/methodology' }
}

/** Предупреждения модели о портфелях. Каждое ведёт туда, где видна причина. */
export function HomeWarnings({
	warnings,
}: {
	warnings: HomeWarningResponse[]
}) {
	return (
		<section
			aria-labelledby="home-warnings-title"
			className="flex flex-col gap-3"
		>
			<h2
				id="home-warnings-title"
				className="text-base font-semibold"
			>
				Предупреждения
				{warnings.length > 0 && (
					<span className="ml-2 text-sm font-normal text-muted-foreground">
						{warnings.length}
					</span>
				)}
			</h2>
			{warnings.length === 0 ? (
				<p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
					Модель не нашла нарушений лимита, концентрации или потери преимущества
					над депозитом. Проверка повторяется при обновлении цен.
				</p>
			) : (
				<ul className="flex flex-col divide-y overflow-hidden rounded-lg border bg-card">
					{warnings.map((warning) => {
						const meta = severityMeta[warning.severity]
						return (
							<li key={warning.id}>
								<Link
									{...linkOf(warning)}
									className="group flex items-start gap-3 p-4 transition-colors hover:bg-muted/50"
								>
									<meta.icon
										aria-hidden
										className={cn('mt-0.5 size-5 shrink-0', meta.tone)}
									/>
									<span className="flex min-w-0 flex-1 flex-col gap-0.5">
										<span className="font-medium">
											<span className="sr-only">{meta.label}: </span>
											{warning.title}
										</span>
										<span className="text-sm text-muted-foreground">
											{warning.text}
										</span>
										{warning.portfolio_name && (
											<span className="text-xs text-subtle-foreground">
												{warning.portfolio_name}
											</span>
										)}
									</span>
									<ChevronRight
										aria-hidden
										className="mt-0.5 size-4 shrink-0 text-subtle-foreground transition-transform group-hover:translate-x-0.5"
									/>
								</Link>
							</li>
						)
					})}
				</ul>
			)}
		</section>
	)
}
