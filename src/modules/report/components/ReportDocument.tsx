import type {
	ReportBlockResponse,
	ReportDocumentResponse,
	ReportFactResponse,
} from '@/shared/api/contract'
import { DescriptionList } from '@/shared/components/elements/DescriptionList'
import { formatDate } from '@/shared/finance/format'

const isFact = (
	item: ReportFactResponse | string,
): item is ReportFactResponse => typeof item !== 'string'

function Block({ block }: { block: ReportBlockResponse }) {
	if (block.kind === 'paragraph')
		return <p className="leading-relaxed">{block.text}</p>
	if (block.kind === 'facts')
		return (
			<DescriptionList
				items={(block.items ?? [])
					.filter(isFact)
					.map((item) => ({ label: item.label, value: item.value }))}
			/>
		)
	if (block.kind === 'list')
		return (
			<ul className="flex list-disc flex-col gap-1.5 pl-5">
				{(block.items ?? []).map((item) => (
					<li key={isFact(item) ? item.label : item}>
						{isFact(item) ? `${item.label}: ${item.value}` : item}
					</li>
				))}
			</ul>
		)
	return (
		<div className="overflow-x-auto">
			<table className="w-full text-sm">
				<thead className="text-left text-muted-foreground">
					<tr>
						{block.columns?.map((column, index) => (
							<th
								key={column}
								className={
									index === 0
										? 'py-2 pr-3 font-normal'
										: 'px-3 py-2 text-right font-normal'
								}
							>
								{column}
							</th>
						))}
					</tr>
				</thead>
				<tbody className="divide-y">
					{block.rows?.map((row) => (
						<tr key={row.join('|')}>
							{row.map((cell, index) => (
								<td
									key={index}
									className={
										index === 0 ? 'py-2 pr-3' : 'px-3 py-2 text-right tabular'
									}
								>
									{cell}
								</td>
							))}
						</tr>
					))}
				</tbody>
			</table>
		</div>
	)
}

export function ReportDocument({
	document,
}: {
	document: ReportDocumentResponse
}) {
	return (
		<article
			data-print-root
			className="flex flex-col gap-8 rounded-lg border bg-card p-5 text-sm sm:p-8"
		>
			<header className="flex flex-col gap-1 border-b pb-5">
				<h2 className="text-title">{document.title}</h2>
				<p className="text-muted-foreground">
					Данные на {formatDate(document.as_of)} · модель{' '}
					{document.model_version ?? '—'}
					{document.is_test && ' · тестовые данные'}
				</p>
			</header>
			{document.sections.map((section) => (
				<section
					key={section.code}
					className="flex break-inside-avoid flex-col gap-3"
				>
					<h3 className="text-base font-semibold">{section.title}</h3>
					{section.blocks.map((block, index) => (
						<Block
							key={index}
							block={block}
						/>
					))}
				</section>
			))}
			<footer className="border-t pt-5 text-xs text-muted-foreground">
				{document.disclaimer}
			</footer>
		</article>
	)
}
