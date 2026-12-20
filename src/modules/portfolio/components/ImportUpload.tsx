import { FileUp } from 'lucide-react'
import { useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { errorMessage } from '@/shared/api/errors'
import { FormField } from '@/shared/components/elements/FormField'
import { SubmitButton } from '@/shared/components/elements/SubmitButton'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from '@/shared/components/ui/card'
import { Textarea } from '@/shared/components/ui/textarea'
import { useCreateImport } from '../queries/mutations'

const SAMPLE = 'ticker,quantity\nVOO,4\nAAPL,10\nGLD,6'
const MAX_FILE_BYTES = 100_000

export function ImportUpload() {
	const navigate = useNavigate()
	const create = useCreateImport()
	const input = useRef<HTMLInputElement>(null)
	const [content, setContent] = useState('')
	const [fileName, setFileName] = useState('positions.csv')
	const [fileError, setFileError] = useState<string>()

	const readFile = async (file: File) => {
		if (file.size > MAX_FILE_BYTES) return setFileError('Файл больше 100 КБ')
		setFileError(undefined)
		setFileName(file.name)
		setContent(await file.text())
	}

	return (
		<Card className="max-w-2xl">
			<CardHeader>
				<CardTitle>Позиции из файла</CardTitle>
				<CardDescription>
					CSV с колонками «тикер» и «количество». Мы создадим виртуальную копию
					по сегодняшним ценам — без связи с брокером.
				</CardDescription>
			</CardHeader>
			<CardContent className="flex flex-col gap-4">
				<input
					ref={input}
					type="file"
					accept=".csv,text/csv,text/plain"
					className="sr-only"
					tabIndex={-1}
					onChange={(event) => {
						const file = event.target.files?.[0]
						if (file) void readFile(file)
					}}
				/>
				<Button
					type="button"
					variant="outline"
					className="w-fit"
					onClick={() => input.current?.click()}
				>
					<FileUp data-icon="inline-start" />
					Выбрать CSV-файл
				</Button>
				<FormField
					id="import-content"
					label="Или вставьте содержимое"
					error={fileError}
				>
					<Textarea
						id="import-content"
						rows={7}
						placeholder={SAMPLE}
						className="tabular"
						value={content}
						onChange={(event) => setContent(event.target.value)}
					/>
				</FormField>
				<Button
					type="button"
					variant="link"
					className="w-fit px-0"
					onClick={() => setContent(SAMPLE)}
				>
					Подставить пример
				</Button>
				{create.isError && (
					<Alert variant="negative">
						<AlertDescription>{errorMessage(create.error)}</AlertDescription>
					</Alert>
				)}
			</CardContent>
			<CardFooter>
				<SubmitButton
					type="button"
					disabled={!content.trim()}
					pending={create.isPending}
					onClick={() =>
						create.mutate(
							{ file_name: fileName, content },
							{
								onSuccess: (record) =>
									void navigate({
										to: '/portfolios/import/$importId',
										params: { importId: record.id },
									}),
							},
						)
					}
				>
					Проверить позиции
				</SubmitButton>
			</CardFooter>
		</Card>
	)
}
