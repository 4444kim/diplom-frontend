import type { CSSProperties } from 'react'
import { Toaster as Sonner, type ToasterProps } from 'sonner'

const style = {
	'--normal-bg': 'var(--popover)',
	'--normal-text': 'var(--popover-foreground)',
	'--normal-border': 'var(--border)',
	'--border-radius': 'var(--radius-control)',
} as CSSProperties

function Toaster(props: ToasterProps) {
	return (
		<Sonner
			theme="light"
			position="top-center"
			style={style}
			{...props}
		/>
	)
}

export { Toaster }
