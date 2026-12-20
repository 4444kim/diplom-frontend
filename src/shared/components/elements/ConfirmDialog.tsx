import type { ReactNode } from 'react'
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from '@/shared/components/ui/alert-dialog'
import { buttonVariants } from '@/shared/components/ui/button'

interface ConfirmDialogProps {
	trigger?: ReactNode
	open?: boolean
	onOpenChange?: (open: boolean) => void
	title: string
	description: ReactNode
	confirmLabel: string
	destructive?: boolean
	pending?: boolean
	onConfirm: () => void
}

export function ConfirmDialog({
	trigger,
	open,
	onOpenChange,
	title,
	description,
	confirmLabel,
	destructive,
	pending,
	onConfirm,
}: ConfirmDialogProps) {
	return (
		<AlertDialog
			open={open}
			onOpenChange={onOpenChange}
		>
			{trigger && <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>}
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>{title}</AlertDialogTitle>
					<AlertDialogDescription>{description}</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel>Отмена</AlertDialogCancel>
					<AlertDialogAction
						disabled={pending}
						className={buttonVariants({
							variant: destructive ? 'destructive' : 'default',
						})}
						onClick={onConfirm}
					>
						{confirmLabel}
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	)
}
