const cssVar = (name: string) =>
	getComputedStyle(document.documentElement).getPropertyValue(name).trim()

export function chartTokens() {
	return {
		line: cssVar('--chart-1'),
		area: cssVar('--chart-3'),
		grid: cssVar('--chart-grid'),
		muted: cssVar('--muted-foreground'),
		marker: cssVar('--chart-5'),
		surface: cssVar('--card'),
		border: cssVar('--border'),
		text: cssVar('--foreground'),
	}
}
