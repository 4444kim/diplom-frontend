import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { ChipGroup } from '@/shared/components/elements/ChipGroup'
import { Disclosure } from '@/shared/components/elements/Disclosure'
import { describedBy, FormField } from '@/shared/components/elements/FormField'
import { NumberInput } from '@/shared/components/elements/NumberInput'
import { formatKzt } from '@/shared/finance/format'
import { TriangleAlert } from 'lucide-react'
import { OptionCards } from '@/shared/components/elements/OptionCards'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Checkbox } from '@/shared/components/ui/checkbox'
import {
	Field,
	FieldError,
	FieldGroup,
	FieldLabel,
	FieldLegend,
	FieldSet,
} from '@/shared/components/ui/field'
import { SubmitButton } from '@/shared/components/elements/SubmitButton'
import {
	capacityLabels,
	instrumentTypeLabels,
	MAX_LOSS_PRESETS,
	riskConsistency,
	willingnessLabels,
} from '../lib/profile'
import {
	riskStepSchema,
	type AmountStepOutput,
	type RiskStepOutput,
	type RiskStepValues,
} from '../validation/profile.schema'
import { StepActions } from './elements/StepActions'

const levels = ['LOW', 'MEDIUM', 'HIGH'] as const
const lossOptions = MAX_LOSS_PRESETS.map((value) => ({
	value: String(value),
	label: `${value}%`,
}))
const instrumentTypes = Object.keys(
	instrumentTypeLabels,
) as (keyof typeof instrumentTypeLabels)[]

interface RiskStepProps {
	defaultValues: RiskStepValues
	investableKzt: number
	goal: AmountStepOutput['goal']
	submitLabel: string
	pending: boolean
	onBack: () => void
	onSubmit: (values: RiskStepOutput) => void
}

export function RiskStep({
	defaultValues,
	investableKzt,
	goal,
	submitLabel,
	pending,
	onBack,
	onSubmit,
}: RiskStepProps) {
	const form = useForm<RiskStepValues, unknown, RiskStepOutput>({
		resolver: zodResolver(riskStepSchema),
		defaultValues,
	})
	const { errors } = form.formState
	const maxLoss = useWatch({ control: form.control, name: 'max_loss_pct' })
	const capacity = useWatch({ control: form.control, name: 'loss_capacity' })
	const willingness = useWatch({
		control: form.control,
		name: 'risk_willingness',
	})
	const mismatch = riskConsistency({
		maxLossPct: maxLoss,
		capacity,
		willingness,
		goal,
	})
	const lossHint =
		maxLoss !== null && maxLoss !== undefined
			? `Это до ${formatKzt((investableKzt * maxLoss) / 100)} от доступной суммы при неблагоприятном сценарии.`
			: undefined

	return (
		<form
			noValidate
			onSubmit={form.handleSubmit(onSubmit)}
			className="flex flex-col gap-6"
		>
			<FieldGroup>
				<Controller
					control={form.control}
					name="loss_capacity"
					render={({ field }) => (
						<FormField
							id="capacity"
							label="Если вы потеряете часть этих денег"
							description="Финансовая способность переносить убытки."
							error={errors.loss_capacity?.message}
						>
							<OptionCards
								label="Способность переносить убытки"
								value={field.value}
								onChange={field.onChange}
								invalid={Boolean(errors.loss_capacity)}
								options={levels.map((item) => ({
									value: item,
									...capacityLabels[item],
								}))}
							/>
						</FormField>
					)}
				/>

				<Controller
					control={form.control}
					name="risk_willingness"
					render={({ field }) => (
						<FormField
							id="willingness"
							label="Портфель за месяц упал на 15 %. Что вы сделаете"
							description="Готовность принимать риск."
							error={errors.risk_willingness?.message}
						>
							<OptionCards
								label="Готовность принимать риск"
								value={field.value}
								onChange={field.onChange}
								invalid={Boolean(errors.risk_willingness)}
								options={levels.map((item) => ({
									value: item,
									...willingnessLabels[item],
								}))}
							/>
						</FormField>
					)}
				/>

				<Controller
					control={form.control}
					name="max_loss_pct"
					render={({ field }) => (
						<FormField
							id="max-loss"
							label="Какую временную потерю вы готовы пережить"
							description={lossHint}
							error={errors.max_loss_pct?.message}
						>
							<ChipGroup
								label="Допустимая потеря"
								value={field.value ? String(field.value) : null}
								options={lossOptions}
								onChange={(next) => field.onChange(Number(next))}
							/>
							<NumberInput
								id="max-loss"
								unit="%"
								allowDecimal
								value={field.value}
								onChange={field.onChange}
								onBlur={field.onBlur}
								className="max-w-32"
								aria-invalid={Boolean(errors.max_loss_pct)}
								aria-describedby={describedBy(
									'max-loss',
									errors.max_loss_pct?.message,
									lossHint,
								)}
							/>
						</FormField>
					)}
				/>

				{mismatch && (
					<Alert variant="warning">
						<TriangleAlert />
						<AlertDescription>{mismatch}</AlertDescription>
					</Alert>
				)}

				<Controller
					control={form.control}
					name="instrument_types"
					render={({ field }) => (
						<FieldSet
							data-invalid={Boolean(errors.instrument_types) || undefined}
						>
							<FieldLegend variant="label">
								Какие инструменты рассматривать
							</FieldLegend>
							<div className="flex flex-wrap gap-x-6 gap-y-3">
								{instrumentTypes.map((type) => (
									<Field
										key={type}
										orientation="horizontal"
										className="w-auto"
									>
										<Checkbox
											id={`type-${type}`}
											checked={field.value.includes(type)}
											onCheckedChange={(checked) =>
												field.onChange(
													checked
														? [...field.value, type]
														: field.value.filter((item) => item !== type),
												)
											}
										/>
										<FieldLabel htmlFor={`type-${type}`}>
											{instrumentTypeLabels[type]}
										</FieldLabel>
									</Field>
								))}
							</div>
							{errors.instrument_types && (
								<FieldError>{errors.instrument_types.message}</FieldError>
							)}
						</FieldSet>
					)}
				/>

				<Disclosure
					summary="Дополнительно"
					defaultOpen={defaultValues.target_annual_pct !== null}
				>
					<Controller
						control={form.control}
						name="target_annual_pct"
						render={({ field }) => (
							<FormField
								id="target"
								label="Ориентир доходности, % годовых"
								description="Необязательно. Это ориентир, а не обещание: модель покажет, достижим ли он в рамках вашего лимита."
								error={errors.target_annual_pct?.message}
							>
								<NumberInput
									id="target"
									unit="%"
									allowDecimal
									value={field.value}
									onChange={field.onChange}
									onBlur={field.onBlur}
									className="max-w-32"
									aria-invalid={Boolean(errors.target_annual_pct)}
								/>
							</FormField>
						)}
					/>
				</Disclosure>
			</FieldGroup>

			<StepActions onBack={onBack}>
				<SubmitButton
					size="lg"
					pending={pending}
					className="flex-1 sm:flex-none"
				>
					{submitLabel}
				</SubmitButton>
			</StepActions>
		</form>
	)
}
