import { Plus, X } from 'lucide-react'
import { useState } from 'react'
import { Badge } from '@/shared/components/ui/badge'
import {
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupInput,
} from '@/shared/components/ui/input-group'

const MAX_TICKERS = 10

interface TickerPickerProps {
	value: string[]
	onChange: (value: string[]) => void
}

export function TickerPicker({ value, onChange }: TickerPickerProps) {
	const [draft, setDraft] = useState('')
	const add = () => {
		const ticker = draft.trim().toUpperCase()
		if (ticker && !value.includes(ticker) && value.length < MAX_TICKERS)
			onChange([...value, ticker])
		setDraft('')
	}

	return (
		<div className="flex flex-col gap-3">
			<InputGroup>
				<InputGroupInput
					aria-label="Тикер"
					placeholder="Например, AAPL"
					autoCapitalize="characters"
					value={draft}
					onChange={(event) => setDraft(event.target.value)}
					onKeyDown={(event) => {
						if (event.key === 'Enter') {
							event.preventDefault()
							add()
						}
					}}
				/>
				<InputGroupAddon align="inline-end">
					<InputGroupButton
						aria-label="Добавить тикер"
						size="icon-sm"
						disabled={!draft.trim() || value.length >= MAX_TICKERS}
						onClick={add}
					>
						<Plus />
					</InputGroupButton>
				</InputGroupAddon>
			</InputGroup>
			{value.length > 0 && (
				<ul className="flex flex-wrap gap-2">
					{value.map((ticker) => (
						<li key={ticker}>
							<Badge
								variant="outline"
								className="h-8 gap-1 pr-1 pl-3 text-sm"
							>
								{ticker}
								<button
									type="button"
									aria-label={`Убрать ${ticker}`}
									className="flex size-6 items-center justify-center rounded-full hover:bg-muted"
									onClick={() =>
										onChange(value.filter((item) => item !== ticker))
									}
								>
									<X className="size-3.5" />
								</button>
							</Badge>
						</li>
					))}
				</ul>
			)}
		</div>
	)
}
