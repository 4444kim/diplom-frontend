import { Link } from '@tanstack/react-router'
import { PageHeader } from '@/shared/components/elements/PageHeader'
import { Button } from '@/shared/components/ui/button'
import { ImportUpload } from '@/modules/portfolio'

export function ImportPage() {
	return (
		<div className="flex flex-col gap-6">
			<PageHeader
				backTo={{ to: '/portfolios/holdings' }}
				title="Импорт позиций"
				description="Файл подходит, если цены покупки не важны. Чтобы учесть среднюю цену и дату покупки, введите позиции вручную."
				actions={
					<Button
						variant="outline"
						asChild
					>
						<Link to="/portfolios/holdings">Ввести вручную</Link>
					</Button>
				}
			/>
			<ImportUpload />
		</div>
	)
}
