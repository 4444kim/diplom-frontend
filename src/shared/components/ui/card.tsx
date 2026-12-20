import type { ComponentProps } from 'react'
import { cn } from '@/shared/lib/cn'

function Card({ className, ...props }: ComponentProps<'section'>) {
	return (
		<section
			data-slot="card"
			className={cn(
				'flex flex-col gap-4 rounded-lg border bg-card p-4 text-card-foreground sm:p-5',
				className,
			)}
			{...props}
		/>
	)
}

function CardHeader({ className, ...props }: ComponentProps<'header'>) {
	return (
		<header
			data-slot="card-header"
			className={cn(
				'grid auto-rows-min items-start gap-1 has-data-[slot=card-action]:grid-cols-[1fr_auto]',
				className,
			)}
			{...props}
		/>
	)
}

function CardTitle({ className, ...props }: ComponentProps<'h2'>) {
	return (
		<h2
			data-slot="card-title"
			className={cn('text-base leading-snug font-semibold', className)}
			{...props}
		/>
	)
}

function CardDescription({ className, ...props }: ComponentProps<'p'>) {
	return (
		<p
			data-slot="card-description"
			className={cn('text-sm text-muted-foreground', className)}
			{...props}
		/>
	)
}

function CardAction({ className, ...props }: ComponentProps<'div'>) {
	return (
		<div
			data-slot="card-action"
			className={cn(
				'col-start-2 row-span-2 row-start-1 self-start justify-self-end',
				className,
			)}
			{...props}
		/>
	)
}

function CardContent({ className, ...props }: ComponentProps<'div'>) {
	return (
		<div
			data-slot="card-content"
			className={cn('flex flex-col gap-3', className)}
			{...props}
		/>
	)
}

function CardFooter({ className, ...props }: ComponentProps<'footer'>) {
	return (
		<footer
			data-slot="card-footer"
			className={cn('flex flex-wrap items-center gap-2', className)}
			{...props}
		/>
	)
}

export {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
}
