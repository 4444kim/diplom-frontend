import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { ChipGroup } from '@/shared/components/elements/ChipGroup'
import { describedBy, FormField } from '@/shared/components/elements/FormField'
import { NumberInput } from '@/shared/components/elements/NumberInput'
import { OptionCards } from '@/shared/components/elements/OptionCards'
import { formatKzt, formatMonths } from '@/shared/finance/format'
import { Button } from '@/shared/components/ui/button'
import {
	Field,
	FieldContent,
	FieldDescription,
	FieldGroup,
	FieldLabel,
} from '@/shared/components/ui/field'
import { Switch } from '@/shared/components/ui/switch'
import { goalLabels, HORIZON_PRESETS, investable } from '../lib/profile'
import {
	amountStepSchema,
	type AmountStepOutput,
	type AmountStepValues,
} from '../validation/profile.schema'
import { StepActions } from './elements/StepActions'

const CUSTOM = 'custom'
const goals = Object.keys(goalLabels) as (keyof typeof goalLabels)[]
const horizonOptions = [
	...HORIZON_PRESETS.map((months) => ({
		value: String(months),
		label: formatMonths(months),
	})),
	{ value: CUSTOM, label: 'Другой' },
]

interface AmountStepProps {
	defaultValues: AmountStepValues
	onNext: (values: AmountStepOutput, raw: AmountStepValues) => void
}

export function AmountStep({ defaultValues, onNext }: AmountStepProps) {
	const form = useForm<AmountStepValues, unknown, AmountStepOutput>({
		resolver: zodResolver(amountStepSchema),
		defaultValues,
	})
	const { errors } = form.formState
	const values = useWatch({ control: form.control })
	const isPreset = HORIZON_PRESETS.some(
		(months) => months === defaultValues.horizon_months,
	)
	const [customHorizon, setCustomHorizon] = useState(!isPreset)
	const available = investable({
		capital_kzt: values.capital_kzt ?? null,
		has_reserve: values.has_reserve ?? false,
		reserve_kzt: values.reserve_kzt ?? null,
	})

	return (
		<form
			noValidate
			onSubmit={form.handleSubmit((output) => onNext(output, form.getValues()))}
			className="flex flex-col gap-6"
		>
			<FieldGroup>
				<FormField
					id="capital"
					label="Сколько вы готовы инвестировать"
					error={errors.capital_kzt?.message}
				>
					<Controller
						control={form.control}
						name="capital_kzt"
						render={({ field }) => (
							<NumberInput
								id="capital"
								unit="₸"
								placeholder="1 000 000"
								value={field.value}
								onChange={field.onChange}
								onBlur={field.onBlur}
								aria-invalid={Boolean(errors.capital_kzt)}
								aria-describedby={describedBy(
									'capital',
									errors.capital_kzt?.message,
								)}
							/>
						)}
					/>
				</FormField>

				<Controller
					control={form.control}
					name="has_reserve"
					render={({ field }) => (
						<Field orientation="horizontal">
							<FieldContent>
								<FieldLabel htmlFor="has-reserve">
									В сумме есть обязательный резерв
								</FieldLabel>
								<FieldDescription>
									Деньги на непредвиденные расходы. Их не будем инвестировать.
								</FieldDescription>
							</FieldContent>
							<Switch
								id="has-reserve"
								checked={field.value}
								onCheckedChange={field.onChange}
							/>
						</Field>
					)}
				/>

				{values.has_reserve && (
					<FormField
						id="reserve"
						label="Размер резерва"
						error={errors.reserve_kzt?.message}
					>
						<Controller
							control={form.control}
							name="reserve_kzt"
							render={({ field }) => (
								<NumberInput
									id="reserve"
									unit="₸"
									value={field.value}
									onChange={field.onChange}
									onBlur={field.onBlur}
									aria-invalid={Boolean(errors.reserve_kzt)}
									aria-describedby={describedBy(
										'reserve',
										errors.reserve_kzt?.message,
									)}
								/>
							)}
						/>
					</FormField>
				)}

				<div className="flex items-baseline justify-between gap-3 rounded-lg bg-secondary px-4 py-3">
					<span className="text-sm text-secondary-foreground">
						Доступно для инвестирования
					</span>
					<span className="tabular text-lg font-semibold">
						{formatKzt(available)}
					</span>
				</div>

				<Controller
					control={form.control}
					name="horizon_months"
					render={({ field }) => (
						<FormField
							id="horizon"
							label="На какой срок"
							error={errors.horizon_months?.message}
						>
							<ChipGroup
								id="horizon"
								label="Срок инвестирования"
								value={
									customHorizon
										? CUSTOM
										: field.value
											? String(field.value)
											: null
								}
								options={horizonOptions}
								onChange={(next) => {
									setCustomHorizon(next === CUSTOM)
									if (next !== CUSTOM) field.onChange(Number(next))
								}}
							/>
							{customHorizon && (
								<NumberInput
									aria-label="Свой срок в месяцах"
									unit="мес."
									value={field.value}
									onChange={field.onChange}
									onBlur={field.onBlur}
									aria-invalid={Boolean(errors.horizon_months)}
									className="max-w-40"
								/>
							)}
						</FormField>
					)}
				/>

				<Controller
					control={form.control}
					name="goal"
					render={({ field }) => (
						<FormField
							id="goal"
							label="Чего вы хотите добиться"
							error={errors.goal?.message}
						>
							<OptionCards
								label="Инвестиционная цель"
								columns={2}
								value={field.value}
								onChange={field.onChange}
								invalid={Boolean(errors.goal)}
								options={goals.map((goal) => ({
									value: goal,
									...goalLabels[goal],
								}))}
							/>
						</FormField>
					)}
				/>
			</FieldGroup>

			<StepActions>
				<Button
					type="submit"
					size="lg"
					className="flex-1 sm:flex-none"
				>
					Продолжить
				</Button>
			</StepActions>
		</form>
	)
}
