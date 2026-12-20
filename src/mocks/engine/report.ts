import type {
	ReportDocumentResponse,
	ReportRequest,
	ReportSectionResponse,
	RunResponse,
} from '@/shared/api/contract'

type SectionCode = ReportRequest['sections'][number]

const percent = (value: number) => `${value.toFixed(2).replace('.', ',')}%`
const share = (value: number) =>
	`${(value * 100).toFixed(1).replace('.', ',')}%`
const money = (value: string) =>
	`${Math.round(Number(value)).toLocaleString('ru-RU')} ₸`

const titles: Record<SectionCode, string> = {
	SUMMARY: 'Итоги анализа',
	ALLOCATION: 'Состав портфеля',
	RISK: 'Риск',
	EXPLANATION: 'Почему такой состав',
	ALTERNATIVES: 'Альтернативные варианты',
	METHODOLOGY: 'Методика и допущения',
}

function blocks(
	code: SectionCode,
	run: RunResponse,
): ReportSectionResponse['blocks'] {
	const result = run.result
	switch (code) {
		case 'SUMMARY':
			return [
				{
					kind: 'facts',
					items: [
						{ label: 'Сумма', value: money(run.params.capital_kzt) },
						{ label: 'Срок', value: `${run.params.horizon_months} мес.` },
						{
							label: 'Допустимая потеря',
							value: percent(run.params.max_loss_pct),
						},
						{ label: 'Позиций', value: String(result?.allocation.length ?? 0) },
					],
				},
				{
					kind: 'paragraph',
					text: result?.explanation?.summary ?? 'Результат недоступен.',
				},
			]
		case 'ALLOCATION':
			return [
				{
					kind: 'table',
					columns: ['Тикер', 'Название', 'Доля', 'Сумма'],
					rows: (result?.allocation ?? []).map((item) => [
						item.ticker,
						item.name,
						share(item.weight),
						money(item.amount_kzt),
					]),
				},
			]
		case 'RISK':
			return result?.metrics
				? [
						{
							kind: 'facts',
							items: [
								{
									label: 'Ожидаемая доходность',
									value: `${percent(result.metrics.expected_return_pct.low)} … ${percent(result.metrics.expected_return_pct.high)}`,
								},
								{
									label: 'Волатильность за год',
									value: percent(result.metrics.volatility_pct),
								},
								{
									label: 'CVaR 95%',
									value: percent(result.metrics.cvar_95_pct),
								},
								{
									label: 'Максимальная просадка',
									value: percent(result.metrics.max_drawdown_pct),
								},
							],
						},
						{
							kind: 'table',
							columns: ['Сценарий', 'Оценка потерь'],
							rows: result.stress.map((item) => [
								item.scenario,
								percent(item.loss_pct),
							]),
						},
					]
				: []
		case 'EXPLANATION':
			return [
				{ kind: 'paragraph', text: result?.explanation?.summary ?? '' },
				{
					kind: 'list',
					items: (result?.explanation?.factors ?? []).map(
						(factor) =>
							`${factor.label}: ${factor.impact > 0 ? 'повышает' : 'снижает'} долю рискованных активов`,
					),
				},
			]
		case 'ALTERNATIVES':
			return [
				{
					kind: 'table',
					columns: ['Вариант', 'Доходность', 'CVaR 95%'],
					rows: (result?.alternatives ?? []).map((item) => [
						item.label,
						percent(item.metrics.expected_return_pct.mid),
						percent(item.metrics.cvar_95_pct),
					]),
				},
			]
		case 'METHODOLOGY':
			return [{ kind: 'list', items: result?.explanation?.assumptions ?? [] }]
	}
}

export function reportDocument(
	run: RunResponse,
	sections: SectionCode[],
): ReportDocumentResponse {
	return {
		title: 'Отчёт по инвестиционному сценарию',
		run_id: run.id,
		as_of: run.as_of,
		model_version: run.model_version,
		is_test: true,
		sections: sections.map((code) => ({
			code,
			title: titles[code],
			blocks: blocks(code, run),
		})),
		disclaimer:
			'Отчёт основан на виртуальном сценарии и тестовых данных. Это не инвестиционная рекомендация и не гарантия доходности.',
	}
}
