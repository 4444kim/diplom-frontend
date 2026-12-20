import { cn } from '@/shared/lib/cn'
import { Skeleton } from '@/shared/components/ui/skeleton'

export function ListSkeleton({
	rows = 5,
	className,
}: {
	rows?: number
	className?: string
}) {
	return (
		<div
			aria-busy
			aria-label="Загрузка"
			className={cn(
				'flex flex-col divide-y rounded-lg border bg-card',
				className,
			)}
		>
			{Array.from({ length: rows }, (_, index) => (
				<div
					key={index}
					className="flex items-center gap-3 p-4"
				>
					<Skeleton className="size-10 rounded-full" />
					<div className="flex flex-1 flex-col gap-2">
						<Skeleton className="h-4 w-1/3" />
						<Skeleton className="h-3 w-1/2" />
					</div>
					<Skeleton className="h-4 w-16" />
				</div>
			))}
		</div>
	)
}

export function CardSkeleton({
	className,
	lines = 3,
}: {
	className?: string
	lines?: number
}) {
	return (
		<div
			aria-busy
			aria-label="Загрузка"
			className={cn(
				'flex flex-col gap-3 rounded-lg border bg-card p-5',
				className,
			)}
		>
			<Skeleton className="h-4 w-1/3" />
			<Skeleton className="h-8 w-1/2" />
			{Array.from({ length: lines - 1 }, (_, index) => (
				<Skeleton
					key={index}
					className="h-3 w-full"
				/>
			))}
		</div>
	)
}

export function PageSkeleton() {
	return (
		<div className="flex flex-col gap-6">
			<Skeleton className="h-8 w-48" />
			<CardSkeleton lines={4} />
			<ListSkeleton rows={3} />
		</div>
	)
}
