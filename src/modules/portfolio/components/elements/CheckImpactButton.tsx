import { Link } from '@tanstack/react-router'
import { FlaskConical } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'
import { usePortfolios } from '../../queries/queries'

/**
 * Flow 3.4: проверить, как актив изменит существующий портфель.
 * Открывает редактор состава с предложением добавить актив; ничего не сохраняет.
 */
export function CheckImpactButton({ ticker }: { ticker: string }) {
	const portfolios = usePortfolios('ACTIVE')
	const list = portfolios.data ?? []
	if (list.length === 0) return null
	const label = `Проверить влияние на портфель`
	if (list.length === 1) {
		const only = list[0]!
		return (
			<Button
				variant="outline"
				asChild
			>
				<Link
					to="/portfolios/$portfolioId/edit"
					params={{ portfolioId: only.id }}
					search={{ add: ticker }}
				>
					<FlaskConical />
					{label}
				</Link>
			</Button>
		)
	}
	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<Button variant="outline">
					<FlaskConical />
					{label}
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="start">
				<DropdownMenuLabel>Какой портфель проверить</DropdownMenuLabel>
				{list.map((portfolio) => (
					<DropdownMenuItem
						key={portfolio.id}
						asChild
					>
						<Link
							to="/portfolios/$portfolioId/edit"
							params={{ portfolioId: portfolio.id }}
							search={{ add: ticker }}
						>
							{portfolio.name}
						</Link>
					</DropdownMenuItem>
				))}
			</DropdownMenuContent>
		</DropdownMenu>
	)
}
