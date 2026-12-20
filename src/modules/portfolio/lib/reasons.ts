const reasons: Record<
	string,
	{ title: string; description: string; fix: string }
> = {
	MAX_WEIGHT_TOO_LOW: {
		title: 'Слишком маленькая доля на позицию',
		description:
			'При таком ограничении сумма долей всех позиций не набирает 100%.',
		fix: 'Увеличьте максимальную долю одной позиции.',
	},
	RISK_LIMIT_EXCEEDED: {
		title: 'Вариант нарушил бы ваш лимит потерь',
		description:
			'Предложенное распределение дало бы оценку потерь выше вашего лимита, поэтому оно отклонено.',
		fix: 'Выберите цель «Снизить риск» или пересмотрите лимит в параметрах.',
	},
}

const fallback = {
	title: 'Вариант не найден',
	description: 'Оптимизатор не смог предложить допустимое распределение.',
	fix: 'Измените условия и попробуйте снова.',
}

export const reasonOf = (code: string | null | undefined) =>
	(code && reasons[code]) || fallback
