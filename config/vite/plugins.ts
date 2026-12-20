import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react from '@vitejs/plugin-react'

export const appPlugins = () => [
	tanstackRouter({ target: 'react', autoCodeSplitting: true }),
	react(),
	tailwindcss(),
]
