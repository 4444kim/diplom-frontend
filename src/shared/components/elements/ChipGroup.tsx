import { cn } from '@/shared/lib/cn'
import {
	ToggleGroup,
	ToggleGroupItem,
} from '@/shared/components/ui/toggle-group'

interface ChipGroupProps<T extends string> {
	value: T | null
	options: readonly { value: T; label: string }[]
	onChange: (value: T) => void
	label: string
	className?: string
	id?: string
}

export function ChipGroup<T extends string>({
	value,
	options,
	onChange,
	label,
	className,
	id,
}: ChipGroupProps<T>) {
	return (
		<ToggleGroup
			id={id}
			type="single"
			value={value ?? ''}
			aria-label={label}
			onValueChange={(next) => {
				if (next) onChange(next as T)
			}}
			className={cn('flex flex-wrap justify-start gap-2', className)}
		>
			{options.map((option) => (
				<ToggleGroupItem
					key={option.value}
					value={option.value}
					className="h-10 min-w-14 flex-none rounded-full border border-border px-4 text-sm data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
				>
					{option.label}
				</ToggleGroupItem>
			))}
		</ToggleGroup>
	)
}
