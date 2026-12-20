import { Printer } from 'lucide-react'
import { useState } from 'react'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import { SubmitButton } from '@/shared/components/elements/SubmitButton'
import { useIdempotencyKey } from '@/shared/hooks/useIdempotencyKey'
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from '@/shared/components/ui/card'
import { Checkbox } from '@/shared/components/ui/checkbox'
import {
	Field,
	FieldContent,
	FieldDescription,
	FieldLabel,
} from '@/shared/components/ui/field'
import { Skeleton } from '@/shared/components/ui/skeleton'
import {
	defaultSections,
	sectionOptions,
	type SectionCode,
} from '../lib/sections'
import { useCreateReport } from '../queries/mutations'
import { useReportPreview } from '../queries/queries'
import { ReportDocument } from './ReportDocument'

export function ReportBuilder({ runId }: { runId: string }) {
	const [sections, setSections] = useState<SectionCode[]>(defaultSections)
	const ordered = sectionOptions
		.map((item) => item.code)
		.filter((code) => sections.includes(code))
	const preview = useReportPreview(runId, ordered)
	const create = useCreateReport()
	const idempotency = useIdempotencyKey()

	const toggle = (code: SectionCode, checked: boolean) =>
		setSections((current) =>
			checked ? [...current, code] : current.filter((item) => item !== code),
		)

	return (
		<div className="grid gap-6 lg:grid-cols-[18rem_1fr] lg:items-start">
			<Card
				data-print-hidden
				className="lg:sticky lg:top-6"
			>
				<CardHeader>
					<CardTitle>Разделы</CardTitle>
				</CardHeader>
				<CardContent className="flex flex-col gap-4">
					{sectionOptions.map((option) => (
						<Field
							key={option.code}
							orientation="horizontal"
						>
							<Checkbox
								id={`section-${option.code}`}
								checked={sections.includes(option.code)}
								onCheckedChange={(checked) =>
									toggle(option.code, checked === true)
								}
							/>
							<FieldContent>
								<FieldLabel htmlFor={`section-${option.code}`}>
									{option.label}
								</FieldLabel>
								<FieldDescription>{option.description}</FieldDescription>
							</FieldContent>
						</Field>
					))}
					<SubmitButton
						type="button"
						disabled={ordered.length === 0 || !preview.data}
						pending={create.isPending}
						onClick={() =>
							create.mutate(
								{
									body: { analysis_run_id: runId, sections: ordered },
									idempotencyKey: idempotency.key,
								},
								{ onSuccess: idempotency.renew },
							)
						}
					>
						<Printer data-icon="inline-start" />
						Сохранить в PDF
					</SubmitButton>
					<p className="text-xs text-muted-foreground">
						Откроется печать — выберите «Сохранить как PDF».
					</p>
				</CardContent>
			</Card>
			{ordered.length === 0 ? (
				<p className="text-sm text-muted-foreground">
					Выберите хотя бы один раздел.
				</p>
			) : preview.isPending ? (
				<Skeleton className="h-[32rem] w-full rounded-lg" />
			) : preview.isError ? (
				<ErrorState
					error={preview.error}
					onRetry={() => void preview.refetch()}
				/>
			) : (
				<ReportDocument document={preview.data} />
			)}
		</div>
	)
}
