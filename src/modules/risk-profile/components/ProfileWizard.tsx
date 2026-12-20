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

interface ProfileWizardProps {
	profile?: ProfileResponse | null
	submitLabel: string
	pending: boolean
	error: unknown
	onSubmit: (request: CreateProfileRequest) => void
}

export function ProfileWizard({
	profile,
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

			{Boolean(error) && (
				<Alert variant="negative">
					<AlertDescription>{errorMessage(error)}</AlertDescription>
				</Alert>
			)}

			{step === 0 || !amount ? (
				<AmountStep
					defaultValues={amount?.raw ?? amountDefaults(profile)}
					onNext={(output, raw) => {
						setAmount({ output, raw })
						setStep(1)
					}}
				/>
			) : (
				<RiskStep
					defaultValues={riskDefaults(profile)}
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
