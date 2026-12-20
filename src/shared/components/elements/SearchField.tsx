import { Search, X } from 'lucide-react'
import {
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupInput,
} from '@/shared/components/ui/input-group'

interface SearchFieldProps {
	value: string
	onChange: (value: string) => void
	placeholder: string
	label: string
	className?: string
}

export function SearchField({
	value,
	onChange,
	placeholder,
	label,
	className,
}: SearchFieldProps) {
	return (
		<InputGroup className={className}>
			<InputGroupAddon>
				<Search />
			</InputGroupAddon>
			<InputGroupInput
				type="search"
				enterKeyHint="search"
				aria-label={label}
				placeholder={placeholder}
				value={value}
				onChange={(event) => onChange(event.target.value)}
			/>
			{value && (
				<InputGroupAddon align="inline-end">
					<InputGroupButton
						size="icon-sm"
						aria-label="Очистить поиск"
						onClick={() => onChange('')}
					>
						<X />
					</InputGroupButton>
				</InputGroupAddon>
			)}
		</InputGroup>
	)
}
