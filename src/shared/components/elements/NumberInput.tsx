import type { ComponentProps } from 'react'
import {
	InputGroup,
	InputGroupAddon,
	InputGroupInput,
	InputGroupText,
} from '@/shared/components/ui/input-group'

const grouping = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 })

type NumberInputProps = Omit<
	ComponentProps<'input'>,
	'value' | 'onChange' | 'type'
> & {
	value: number | null | undefined
	onChange: (value: number | null) => void
	unit?: string
	allowDecimal?: boolean
}

function parse(raw: string, allowDecimal: boolean) {
	const normalized = raw.replace(/\s/g, '').replace(',', '.')
	const cleaned = allowDecimal
		? normalized.replace(/[^\d.]/g, '')
		: normalized.replace(/\D/g, '')
	if (!cleaned) return null
	const parsed = Number(cleaned)
	return Number.isFinite(parsed) ? parsed : null
}

export function NumberInput({
	value,
	onChange,
	unit,
	allowDecimal = false,
	...props
}: NumberInputProps) {
	return (
		<InputGroup>
			<InputGroupInput
				inputMode={allowDecimal ? 'decimal' : 'numeric'}
				autoComplete="off"
				value={
					value === null || value === undefined ? '' : grouping.format(value)
				}
				onChange={(event) => onChange(parse(event.target.value, allowDecimal))}
				className="tabular"
				{...props}
			/>
			{unit && (
				<InputGroupAddon align="inline-end">
					<InputGroupText>{unit}</InputGroupText>
				</InputGroupAddon>
			)}
		</InputGroup>
	)
}
