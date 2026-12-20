import { defineConfig } from 'vite'
import { build } from './config/vite/build'
import { alias } from './config/vite/paths'
import { appPlugins } from './config/vite/plugins'

export default defineConfig({
	plugins: appPlugins(),
	resolve: { alias },
	build,
})
