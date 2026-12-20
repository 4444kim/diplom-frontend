import type {
	RiskResponse,
	VersionSummaryResponse,
} from '@/shared/api/contract'
import type { BadgeVariant } from '@/shared/components/ui/badge'

export const limitStatusMeta: Record<
	RiskResponse['limit_status'],
	{ label: string; variant: BadgeVariant; description: string }
> = {
	WITHIN: {
		label: 'В пределах лимита',
		variant: 'positive',
		description: 'Историческая просадка ниже вашего лимита потерь.',
	},
	NEAR: {
		label: 'Близко к лимиту',
		variant: 'warning',
		description: 'Историческая просадка приближается к вашему лимиту потерь.',
	},
	ABOVE: {
		label: 'Выше лимита',
		variant: 'negative',
		description:
			'Историческая просадка превысила ваш лимит. Стоит пересмотреть портфель.',
	},
	UNKNOWN: {
		label: 'Нет оценки',
		variant: 'neutral',
		description: 'Пока недостаточно данных, чтобы сравнить риск с лимитом.',
	},
}

export const versionSourceLabels: Record<
	VersionSummaryResponse['source'],
	string
> = {
	ANALYSIS: 'Создан по анализу',
	OPTIMIZATION: 'Оптимизация',
	IMPORT: 'Импорт из файла',
	MANUAL: 'Изменение состава',
	HOLDINGS: 'Существующие активы',
}

export const objectiveMeta = {
	MIN_RISK: {
		label: 'Снизить риск',
		description:
			'Уменьшить оценку потерь, даже если ожидаемая доходность станет ниже.',
	},
	BALANCED: {
		label: 'Сбалансировать',
		description: 'Выровнять вклад позиций в риск без резких изменений.',
	},
	MAX_RETURN: {
		label: 'Повысить доходность',
		description:
			'Увеличить ожидаемую доходность, не выходя за ваш лимит потерь.',
	},
} as const

export type Objective = keyof typeof objectiveMeta
