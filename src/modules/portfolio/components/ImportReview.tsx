import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import type { ImportRowResponse } from '@/shared/api/contract'
import { errorMessage } from '@/shared/api/errors'
import { ErrorState } from '@/shared/components/elements/ErrorState'
import { FormField } from '@/shared/components/elements/FormField'
import { PageSkeleton } from '@/shared/components/elements/Skeletons'
import { SubmitButton } from '@/shared/components/elements/SubmitButton'
import { useIdempotencyKey } from '@/shared/hooks/useIdempotencyKey'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import {
	Card,
	CardContent,
	CardFooter,
	CardHeader,
	CardTitle,
} from '@/shared/components/ui/card'
import { Input } from '@/shared/components/ui/input'
import {
	useConfirmImport,
	useDeleteImportRow,
	useUpdateImportRow,
} from '../queries/mutations'
import { useImport } from '../queries/queries'

const issueLabels: Record<NonNullable<ImportRowResponse['issue']>, string> = {
	UNKNOWN_TICKER: 'Неизвестный тикер',
	INVALID_QUANTITY: 'Неверное количество',
	DUPLICATE_TICKER: 'Повтор тикера',
}

function ImportRow({ row }: { row: ImportRowResponse }) {
	const update = useUpdateImportRow()
	const remove = useDeleteImportRow()
	const commit = (field: 'ticker' | 'quantity', value: string) => {
		const current =
			field === 'ticker' ? (row.ticker ?? row.raw_ticker) : (row.quantity ?? '')
		if (value.trim() && value.trim() !== current)
			update.mutate({ rowId: row.id, body: { [field]: value.trim() } })
	}

	return (
		<li className="grid grid-cols-[1fr_1fr_auto] items-start gap-2 py-3">
			<div className="flex flex-col gap-1">
				<Input
					aria-label={`Тикер, строка ${row.line}`}
					defaultValue={row.ticker ?? row.raw_ticker}
					aria-invalid={
						row.issue === 'UNKNOWN_TICKER' || row.issue === 'DUPLICATE_TICKER'
					}
					onBlur={(event) => commit('ticker', event.target.value)}
				/>
				{row.issue && <Badge variant="warning">{issueLabels[row.issue]}</Badge>}
			</div>
			<Input
				aria-label={`Количество, строка ${row.line}`}
				inputMode="decimal"
				defaultValue={row.quantity ?? ''}
				aria-invalid={row.issue === 'INVALID_QUANTITY'}
				onBlur={(event) => commit('quantity', event.target.value)}
			/>
			<Button
				variant="ghost"
				size="icon"
				aria-label={`Удалить строку ${row.line}`}
				disabled={remove.isPending}
				onClick={() => remove.mutate(row.id)}
			>
				<Trash2 />
			</Button>
		</li>
	)
}

export function ImportReview({ importId }: { importId: string }) {
	const navigate = useNavigate()
	const record = useImport(importId)
	const confirm = useConfirmImport(importId)
	const idempotency = useIdempotencyKey()
	const [name, setName] = useState('')

	if (record.isPending) return <PageSkeleton />
	if (record.isError)
		return (
			<ErrorState
				error={record.error}
				onRetry={() => void record.refetch()}
			/>
		)

	const data = record.data
	const ready = data.issues_count === 0 && data.valid_count > 0

	return (
		<Card className="max-w-2xl">
			<CardHeader>
				<CardTitle>{data.file_name}</CardTitle>
				<p className="text-sm text-muted-foreground">
					Распознано строк: {data.rows.length} · без ошибок: {data.valid_count}
				</p>
			</CardHeader>
			<CardContent className="flex flex-col gap-4">
				<div className="grid grid-cols-[1fr_1fr_2.75rem] gap-2 text-xs text-muted-foreground">
					<span>Тикер</span>
					<span>Количество</span>
				</div>
				<ul className="-mt-4 flex flex-col divide-y">
					{data.rows.map((row) => (
						<ImportRow
							key={`${row.id}:${row.ticker}:${row.quantity}`}
							row={row}
						/>
					))}
				</ul>
				{data.issues_count > 0 && (
					<Alert variant="warning">
						<AlertDescription>
							Исправьте или удалите строки с ошибками, чтобы продолжить.
						</AlertDescription>
					</Alert>
				)}
				<FormField
					id="import-name"
					label="Название портфеля"
				>
					<Input
						id="import-name"
						placeholder={data.file_name.replace(/\.[^.]+$/, '')}
						value={name}
						onChange={(event) => setName(event.target.value)}
					/>
				</FormField>
				{confirm.isError && (
					<Alert variant="negative">
						<AlertDescription>{errorMessage(confirm.error)}</AlertDescription>
					</Alert>
				)}
			</CardContent>
			<CardFooter>
				<SubmitButton
					type="button"
					disabled={!ready}
					pending={confirm.isPending}
					onClick={() =>
						confirm.mutate(
							{
								name: name.trim() || undefined,
								idempotencyKey: idempotency.key,
							},
							{
								onSuccess: (result) => {
									if (result.portfolio_id)
										void navigate({
											to: '/portfolios/$portfolioId',
											params: { portfolioId: result.portfolio_id },
										})
								},
							},
						)
					}
				>
					Создать виртуальный портфель
				</SubmitButton>
			</CardFooter>
		</Card>
	)
}
