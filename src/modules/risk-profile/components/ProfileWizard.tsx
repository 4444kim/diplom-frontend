import { useState } from 'react'
import type {
	CreateProfileRequest,
	ProfileResponse,
} from '@/shared/api/contract'
import { errorMessage } from '@/shared/api/errors'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Progress } from '@/shared/components/ui/progress'
import {
	amountDefaults,
	investable,
	riskDefaults,
	toRequest,
} from '../lib/profile'
import type {
	AmountStepOutput,
	AmountStepValues,
} from '../validation/profile.schema'
import type { ParameterSuggestion } from '../search'
import { AmountStep } from './AmountStep'
import { RiskStep } from './RiskStep'

const steps = [
	{
		title: 'Сумма и срок',
		description:
			'Сколько, на какой срок и ради чего вы планируете инвестировать.',
	},
	{
		title: 'Риск и предпочтения',
		description:
			'Как потеря повлияет на вас, сколько вы готовы временно потерять и что рассматривать.',
	},
]

const suggestionLabels: Record<
	ParameterSuggestion['field'],
	(value: number) => string
> = {
	max_loss_pct: (value) => `допустимая потеря ${value} %`,
	horizon_months: (value) => `срок ${value} мес.`,
	target_annual_pct: (value) => `ориентир доходности ${value} % годовых`,
}

interface ProfileWizardProps {
	profile?: ProfileResponse | null
	suggestion?: ParameterSuggestion
	submitLabel: string
	pending: boolean
	error: unknown
	onSubmit: (request: CreateProfileRequest) => void
}

export function ProfileWizard({
	profile,
	suggestion,
	submitLabel,
	pending,
	error,
	onSubmit,
}: ProfileWizardProps) {
	const [step, setStep] = useState<0 | 1>(0)
	const [amount, setAmount] = useState<{
		output: AmountStepOutput
		raw: AmountStepValues
	} | null>(null)
	const current = steps[step] ?? steps[0]
	const amountStart = amountDefaults(profile)
	const riskStart = riskDefaults(profile)
	if (suggestion?.field === 'horizon_months')
		amountStart.horizon_months = suggestion.value
	if (suggestion?.field === 'max_loss_pct')
		riskStart.max_loss_pct = suggestion.value
	if (suggestion?.field === 'target_annual_pct')
		riskStart.target_annual_pct = suggestion.value
	const previous =
		suggestion && profile
			? suggestion.field === 'horizon_months'
				? `${profile.horizon_months} мес.`
				: suggestion.field === 'max_loss_pct'
					? `${profile.max_loss_pct} %`
					: profile.target_annual_pct === null
						? 'не задан'
						: `${profile.target_annual_pct} %`
			: null

	return (
		<div className="flex flex-col gap-6">
			<div className="flex flex-col gap-3">
				<div className="flex items-center justify-between text-sm text-muted-foreground">
					<span>Шаг {step + 1} из 2</span>
				</div>
				<Progress
					value={(step + 1) * 50}
					aria-label={`Шаг ${step + 1} из 2`}
				/>
				<div className="flex flex-col gap-1">
					<h1 className="text-title">{current?.title}</h1>
					<p className="text-sm text-muted-foreground">
						{current?.description}
					</p>
				</div>
			</div>

			{suggestion && (
				<Alert variant="info">
					<AlertDescription>
						В форму подставлено:{' '}
						{suggestionLabels[suggestion.field](suggestion.value)}
						{previous && ` (было ${previous})`}. Это только предложение:
						проверьте значения и сохраните, если согласны.
					</AlertDescription>
				</Alert>
			)}

			{Boolean(error) && (
				<Alert variant="negative">
					<AlertDescription>{errorMessage(error)}</AlertDescription>
				</Alert>
			)}

			{step === 0 || !amount ? (
				<AmountStep
					defaultValues={amount?.raw ?? amountStart}
					onNext={(output, raw) => {
						setAmount({ output, raw })
						setStep(1)
					}}
				/>
			) : (
				<RiskStep
					defaultValues={riskStart}
					investableKzt={investable(amount.output) ?? 0}
					goal={amount.output.goal}
					submitLabel={submitLabel}
					pending={pending}
					onBack={() => setStep(0)}
					onSubmit={(risk) => onSubmit(toRequest(amount.output, risk))}
				/>
			)}
		</div>
	)
}
