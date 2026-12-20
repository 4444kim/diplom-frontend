import type { ReportRequest } from '@/shared/api/contract'

export type SectionCode = ReportRequest['sections'][number]

export const sectionOptions: {
	code: SectionCode
	label: string
	description: string
}[] = [
	{
		code: 'SUMMARY',
		label: 'Сводка',
		description: 'Параметры и главный вывод',
	},
	{
		code: 'ALLOCATION',
		label: 'Состав портфеля',
		description: 'Инструменты, доли и суммы',
	},
	{
		code: 'RISK',
		label: 'Риск',
		description: 'Оценки потерь и стресс-сценарии',
	},
	{
		code: 'EXPLANATION',
		label: 'Объяснение',
		description: 'Факторы и допущения',
	},
	{
		code: 'ALTERNATIVES',
		label: 'Альтернативы',
		description: 'Другие допустимые варианты',
	},
	{
		code: 'METHODOLOGY',
		label: 'Методика',
		description: 'Данные, модель и ограничения',
	},
]

export const defaultSections: SectionCode[] = [
	'SUMMARY',
	'ALLOCATION',
	'RISK',
	'EXPLANATION',
	'METHODOLOGY',
]
