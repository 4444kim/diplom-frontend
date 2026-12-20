import { cn } from '@/shared/lib/cn'
import {
	ToggleGroup,
	ToggleGroupItem,
} from '@/shared/components/ui/toggle-group'

interface SegmentedProps<T extends string> {
	value: T
	options: readonly { value: T; label: string }[]
	onChange: (value: T) => void
	label: string
	className?: string
}

export function Segmented<T extends string>({
	value,
	options,
	onChange,
	label,
	className,
}: SegmentedProps<T>) {
	return (
		<ToggleGroup
			type="single"
			value={value}
			aria-label={label}
			onValueChange={(next) => {
				if (next) onChange(next as T)
			}}
			className={cn(
				'w-full max-w-full overflow-x-auto rounded-md bg-muted p-1 sm:w-fit',
				className,
			)}
		>
			{options.map((option) => (
				<ToggleGroupItem
					key={option.value}
					value={option.value}
					className="h-9 flex-1 rounded-sm px-3 text-sm text-muted-foreground data-[state=on]:bg-card data-[state=on]:text-foreground sm:flex-none"
				>
					{option.label}
				</ToggleGroupItem>
			))}
		</ToggleGroup>
	)
}
