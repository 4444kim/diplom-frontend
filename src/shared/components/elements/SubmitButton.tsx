import type { ComponentProps } from 'react'
import { Button } from '@/shared/components/ui/button'
import { Spinner } from '@/shared/components/ui/spinner'

type SubmitButtonProps = ComponentProps<typeof Button> & { pending?: boolean }

export function SubmitButton({
	pending,
	disabled,
	children,
	...props
}: SubmitButtonProps) {
	return (
		<Button
			type="submit"
			disabled={pending || disabled}
			{...props}
		>
			{pending && <Spinner data-icon="inline-start" />}
			{children}
		</Button>
	)
}
