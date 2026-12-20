import { FlaskConical } from 'lucide-react'
import { cn } from '@/shared/lib/cn'
import { formatDate } from './format'

interface DataStampProps {
	asOf: string | null | undefined
	label?: string
	isTest?: boolean
	className?: string
}

export function DataStamp({
	asOf,
	label = 'Данные на',
	isTest,
	className,
}: DataStampProps) {
	return (
		<p
			className={cn(
				'inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground',
				className,
			)}
		>
			<span>
				{label} {formatDate(asOf)}
			</span>
			{isTest && (
				<span className="inline-flex items-center gap-1 text-warning">
					<FlaskConical
						aria-hidden
						className="size-3"
					/>
					тестовые данные
				</span>
			)}
		</p>
	)
}
