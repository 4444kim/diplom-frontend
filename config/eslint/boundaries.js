const OLD_ROUTER = {
	regex: '^react-router(-dom)?(/.*)?$',
	message: "Роутер — '@tanstack/react-router', маршруты — src/routes.",
}

const MOCKS = {
	group: ['@/mocks', '@/mocks/*'],
	message: 'Моки подключает только shared/api/http.ts.',
}

const UPPER_LAYERS = {
	group: ['@/modules/*', '@/pages/*', '@/app/*', '@/routes/*'],
	message: 'shared — нижний слой и не знает о фичах.',
}

const MODULE_INTERNALS = {
	group: ['@/modules/*/*', '!@/modules/*/index', '!@/modules/*/search', '!@/modules/*/light'],
	message: 'В модуль — только через index.ts, search.ts или light.ts.',
}

const UI_KIT = {
	group: [
		'@/shared/components/elements/*',
		'@/shared/api/*',
		'@/shared/finance/*',
	],
	message: 'ui — кит без знания о приложении.',
}

const restrict = (...patterns) => [
	'error',
	{ patterns: [...patterns, OLD_ROUTER] },
]

export const boundaryBlocks = [
	{
		files: ['src/shared/**'],
		ignores: ['src/shared/api/http.ts'],
		rules: { 'no-restricted-imports': restrict(UPPER_LAYERS, MOCKS) },
	},
	{
		files: ['src/shared/components/ui/**'],
		rules: { 'no-restricted-imports': restrict(UPPER_LAYERS, MOCKS, UI_KIT) },
	},
	{
		files: ['src/modules/**', 'src/pages/**', 'src/app/**', 'src/routes/**'],
		rules: { 'no-restricted-imports': restrict(MODULE_INTERNALS, MOCKS) },
	},
	{
		files: ['src/mocks/**'],
		rules: {
			'no-restricted-imports': restrict({
				...UPPER_LAYERS,
				message: 'Моки опираются только на контракт API из shared.',
			}),
		},
	},
]
