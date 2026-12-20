import { defineConfig, globalIgnores } from 'eslint/config'
import { boundaryBlocks } from './config/eslint/boundaries.js'
import { languageBlocks } from './config/eslint/language.js'

export default defineConfig([
	globalIgnores([
		'dist',
		'src/shared/api/contract.gen.ts',
		'src/routeTree.gen.ts',
	]),
	...languageBlocks,
	...boundaryBlocks,
])
