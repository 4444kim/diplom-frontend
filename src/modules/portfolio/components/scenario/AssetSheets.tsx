import { useState } from 'react'
import { NumberInput } from '@/shared/components/elements/NumberInput'
import { OptionCards } from '@/shared/components/elements/OptionCards'
import { ResponsiveSheet } from '@/shared/components/elements/ResponsiveSheet'
import { formatKzt, formatShare } from '@/shared/finance/format'
import { Button } from '@/shared/components/ui/button'
import {
	Field,
	FieldError,
	FieldGroup,
	FieldLabel,
} from '@/shared/components/ui/field'
import { InstrumentPicker } from '@/modules/market'
import {
	cashOf,
	freedLabels,
	fundingLabels,
	invested,
	totalOf,
	type FreedFunds,
	type FundingSource,
	type ScenarioDraft,
} from '../../lib/scenario'

const MIN_AMOUNT = 1000

interface PickedInstrument {
	ticker: string
	name: string
}

interface AddAssetSheetProps {
	open: boolean
	onOpenChange: (open: boolean) => void
	draft: ScenarioDraft
	initialInstrument?: PickedInstrument | null
	onAdd: (input: {
		ticker: string
		name: string
		amount: number
		source: FundingSource
	}) => void
}

/** Добавление актива (Flow 8.1): что, на какую сумму и откуда деньги. */
export function AddAssetSheet({
	open,
	onOpenChange,
	draft,
	initialInstrument = null,
	onAdd,
}: AddAssetSheetProps) {
	const [instrument, setInstrument] = useState<PickedInstrument | null>(
		initialInstrument,
	)
	const [amount, setAmount] = useState<number | null>(null)
	const cash = Math.max(cashOf(draft), 0)
	const pool = invested(draft)
	const [source, setSource] = useState<FundingSource>(
		cash >= MIN_AMOUNT ? 'cash' : 'extra',
	)
	const [touched, setTouched] = useState(false)

	const value = amount ?? 0
	const errors: string[] = []
	if (!instrument) errors.push('Выберите инструмент.')
	if (value < MIN_AMOUNT)
		errors.push(`Укажите сумму от ${formatKzt(MIN_AMOUNT)}.`)
	if (source === 'cash' && value > cash)
		errors.push(
			`Свободных средств ${formatKzt(cash)}: этого не хватает на покупку.`,
		)
	if (source === 'rebalance' && value >= pool)
		errors.push('Сумма должна быть меньше вложенной в остальные позиции.')

	const totalAfter = totalOf(draft) + (source === 'extra' ? value : 0)
	const current =
		draft.positions.find((item) => item.ticker === instrument?.ticker)
			?.amount ?? 0
	const shareAfter = totalAfter ? (current + value) / totalAfter : 0

	const submit = () => {
		setTouched(true)
		if (errors.length || !instrument) return
		onAdd({
			ticker: instrument.ticker,
			name: instrument.name,
			amount: value,
			source,
		})
		onOpenChange(false)
	}

	return (
		<ResponsiveSheet
			open={open}
			onOpenChange={onOpenChange}
			title="Добавить актив в сценарий"
			description="Портфель не изменится, пока вы не сохраните новую версию."
			footer={
				<>
					<Button
						variant="outline"
						onClick={() => onOpenChange(false)}
					>
						Отмена
					</Button>
					<Button onClick={submit}>Добавить в сценарий</Button>
				</>
			}
		>
			<FieldGroup>
				<Field>
					<FieldLabel>Инструмент</FieldLabel>
					<InstrumentPicker
						value={instrument}
						onChange={setInstrument}
					/>
				</Field>
				<Field>
					<FieldLabel htmlFor="add-amount">Сумма покупки</FieldLabel>
					<NumberInput
						id="add-amount"
						value={amount}
						onChange={setAmount}
						unit="₸"
						placeholder="Например, 200 000"
					/>
					{instrument && value > 0 && (
						<p className="text-xs text-muted-foreground">
							Доля {instrument.ticker} после изменения:{' '}
							<span className="tabular text-foreground">
								{formatShare(shareAfter)}
							</span>
						</p>
					)}
				</Field>
				<Field>
					<FieldLabel>Источник денег</FieldLabel>
					<OptionCards
						label="Источник денег"
						value={source}
						onChange={setSource}
						options={(Object.keys(fundingLabels) as FundingSource[]).map(
							(key) => ({
								value: key,
								...fundingLabels[key],
								disabled: key === 'cash' && cash < MIN_AMOUNT,
								disabledReason:
									key === 'cash'
										? 'Свободных средств в портфеле нет.'
										: undefined,
							}),
						)}
					/>
				</Field>
				{touched && errors.length > 0 && (
					<FieldError>{errors.join(' ')}</FieldError>
				)}
			</FieldGroup>
		</ResponsiveSheet>
	)
}

/** Удаление позиции (Flow 8.2): куда направить высвобожденные деньги. */
export function RemoveAssetSheet({
	ticker,
	draft,
	onOpenChange,
	onRemove,
}: {
	ticker: string | null
	draft: ScenarioDraft
	onOpenChange: (open: boolean) => void
	onRemove: (ticker: string, freed: FreedFunds) => void
}) {
	const [freed, setFreed] = useState<FreedFunds>('cash')
	const item = draft.positions.find((position) => position.ticker === ticker)
	const others = draft.positions.filter(
		(position) => position.ticker !== ticker && position.amount > 0,
	).length
	return (
		<ResponsiveSheet
			open={ticker !== null}
			onOpenChange={onOpenChange}
			title={`Исключить ${ticker ?? ''} из сценария`}
			description={
				item
					? `Высвободится ${formatKzt(item.amount)}. Оценку последствий вы увидите до сохранения.`
					: undefined
			}
			footer={
				<>
					<Button
						variant="outline"
						onClick={() => onOpenChange(false)}
					>
						Отмена
					</Button>
					<Button
						variant="destructive"
						onClick={() => {
							if (ticker) onRemove(ticker, freed)
							onOpenChange(false)
						}}
					>
						Исключить
					</Button>
				</>
			}
		>
			<OptionCards
				label="Куда направить деньги"
				value={freed}
				onChange={setFreed}
				options={(Object.keys(freedLabels) as FreedFunds[]).map((key) => ({
					value: key,
					...freedLabels[key],
					disabled: key === 'rebalance' && others === 0,
					disabledReason:
						key === 'rebalance'
							? 'Других позиций нет: распределять не на что.'
							: undefined,
				}))}
			/>
		</ResponsiveSheet>
	)
}
