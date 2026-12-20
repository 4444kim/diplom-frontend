import { Link } from '@tanstack/react-router'
import { History } from 'lucide-react'
import { PageHeader } from '@/shared/components/elements/PageHeader'
import { Button } from '@/shared/components/ui/button'
import { AnalysisSetup } from '@/modules/analysis'

export function AnalysisSetupPage() {
	return (
		<div className="flex flex-col gap-6">
			<PageHeader
				title="Анализ"
				description="Подбор виртуального портфеля под ваши параметры."
				actions={
					<Button
						asChild
						variant="outline"
					>
						<Link to="/analysis/history">
							<History data-icon="inline-start" />
							История
						</Link>
					</Button>
				}
			/>
			<AnalysisSetup />
		</div>
	)
}
