import type { ComponentProps } from 'react'
import { cn } from '@/shared/lib/cn'
import { formatKzt, formatUsd } from './format'

type MoneyProps = Omit<ComponentProps<'span'>, 'children'> & {
	value: number | string | null | undefined
	currency?: 'KZT' | 'USD'
	signed?: boolean
	compact?: boolean
}

export function Money({
	value,
	currency = 'KZT',
	signed,
	compact,
	className,
	...props
}: MoneyProps) {
	const format = currency === 'KZT' ? formatKzt : formatUsd
	return (
		<span
			className={cn('tabular whitespace-nowrap', className)}
			{...props}
		>
			{format(value, { signed, compact })}
		</span>
	)
}
