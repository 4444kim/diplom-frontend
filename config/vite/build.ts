import type { BuildOptions } from 'vite'

export const build: BuildOptions = {
	target: 'es2022',
	sourcemap: false,
	chunkSizeWarningLimit: 600,
}
