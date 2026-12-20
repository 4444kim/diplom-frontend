import { useId } from 'react'
import { cn } from '@/shared/lib/cn'
import { RadioGroup, RadioGroupItem } from '@/shared/components/ui/radio-group'

interface Option<T extends string> {
	value: T
	label: string
	text: string
	disabled?: boolean
	/** Почему вариант недоступен — показывается вместо описания. */
	disabledReason?: string
}

/** Выбор одного варианта с пояснением. Подходит, когда последствия выбора важнее краткости. */
export function OptionCards<T extends string>({
	value,
	options,
	onChange,
	label,
	columns = 1,
	invalid,
}: {
	value: T | null
	options: Option<T>[]
	onChange: (value: T) => void
	label: string
	columns?: 1 | 2
	invalid?: boolean
}) {
	const id = useId()
	return (
		<RadioGroup
			value={value ?? ''}
			onValueChange={(next) => onChange(next as T)}
			aria-label={label}
			aria-invalid={invalid || undefined}
			className={cn('grid gap-2', columns === 2 && 'sm:grid-cols-2')}
		>
			{options.map((option) => {
				const itemId = `${id}-${option.value}`
				return (
					<label
						key={option.value}
						htmlFor={itemId}
						className={cn(
							'flex cursor-pointer items-start gap-3 rounded-md border p-3 transition-colors hover:border-border-strong',
							value === option.value && 'border-primary/70 bg-primary/5',
							invalid && value === null && 'border-negative/60',
							option.disabled &&
								'cursor-not-allowed opacity-60 hover:border-border',
						)}
					>
						<RadioGroupItem
							id={itemId}
							value={option.value}
							disabled={option.disabled}
							className="mt-0.5"
						/>
						<span className="flex flex-col gap-0.5">
							<span className="text-sm font-medium">{option.label}</span>
							<span className="text-xs text-muted-foreground">
								{option.disabled && option.disabledReason
									? option.disabledReason
									: option.text}
							</span>
						</span>
					</label>
				)
			})}
		</RadioGroup>
	)
}
