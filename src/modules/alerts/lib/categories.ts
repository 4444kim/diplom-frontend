import { Database, FolderOpen, Sparkles, type LucideIcon } from 'lucide-react'
import type { AlertResponse } from '@/shared/api/contract'

type Category = AlertResponse['category']

export const categoryMeta: Record<
	Category,
	{ label: string; description: string; icon: LucideIcon }
> = {
	ANALYSIS: {
		label: 'Анализ',
		description: 'Готовность расчёта, отказ или нехватка данных.',
		icon: Sparkles,
	},
	PORTFOLIO: {
		label: 'Портфели',
		description: 'Создание портфеля, оптимизация, импорт.',
		icon: FolderOpen,
	},
	DATA: {
		label: 'Данные',
		description: 'Задержки и сбои загрузки котировок.',
		icon: Database,
	},
}
