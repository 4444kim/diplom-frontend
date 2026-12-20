const cssVar = (name: string) =>
	getComputedStyle(document.documentElement).getPropertyValue(name).trim()

/** Цвета графиков читаются из CSS-переменных темы, чтобы не дублировать палитру в коде. */
export function chartTokens() {
	return {
		line: cssVar('--chart-fact'),
		estimate: cssVar('--color-estimate'),
		deposit: cssVar('--color-deposit'),
		up: cssVar('--color-up'),
		down: cssVar('--color-down'),
		grid: cssVar('--chart-grid'),
		crosshair: cssVar('--chart-crosshair'),
		muted: cssVar('--muted-foreground'),
		marker: cssVar('--chart-5'),
		surface: cssVar('--card'),
		raised: cssVar('--popover'),
		border: cssVar('--border'),
		text: cssVar('--foreground'),
		palette: [1, 2, 3, 4, 5, 6].map((index) => cssVar(`--chart-${index}`)),
	}
}
