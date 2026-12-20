import type { ReactNode } from 'react'
import {
	Field,
	FieldDescription,
	FieldError,
	FieldLabel,
} from '@/shared/components/ui/field'

interface FormFieldProps {
	id: string
	label: ReactNode
	description?: ReactNode
	error?: string
	children: ReactNode
	className?: string
}

export function FormField({
	id,
	label,
	description,
	error,
	children,
	className,
}: FormFieldProps) {
	return (
		<Field
			data-invalid={Boolean(error) || undefined}
			className={className}
		>
			<FieldLabel htmlFor={id}>{label}</FieldLabel>
			{children}
			{description && !error && (
				<FieldDescription id={`${id}-description`}>
					{description}
				</FieldDescription>
			)}
			{error && <FieldError id={`${id}-error`}>{error}</FieldError>}
		</Field>
	)
}

export const describedBy = (
	id: string,
	error?: string,
	description?: ReactNode,
) => (error ? `${id}-error` : description ? `${id}-description` : undefined)
