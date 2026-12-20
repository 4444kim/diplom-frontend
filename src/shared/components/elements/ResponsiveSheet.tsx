import type { ReactNode } from 'react'
import { useIsDesktop } from '@/shared/hooks/useMediaQuery'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@/shared/components/ui/dialog'
import {
	Drawer,
	DrawerContent,
	DrawerDescription,
	DrawerFooter,
	DrawerHeader,
	DrawerTitle,
} from '@/shared/components/ui/drawer'

interface ResponsiveSheetProps {
	open: boolean
	onOpenChange: (open: boolean) => void
	title: ReactNode
	description?: ReactNode
	children: ReactNode
	footer?: ReactNode
}

export function ResponsiveSheet({
	open,
	onOpenChange,
	title,
	description,
	children,
	footer,
}: ResponsiveSheetProps) {
	const isDesktop = useIsDesktop()

	if (isDesktop)
		return (
			<Dialog
				open={open}
				onOpenChange={onOpenChange}
			>
				<DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
					<DialogHeader>
						<DialogTitle>{title}</DialogTitle>
						<DialogDescription className={description ? undefined : 'sr-only'}>
							{description ?? title}
						</DialogDescription>
					</DialogHeader>
					{children}
					{footer && <DialogFooter>{footer}</DialogFooter>}
				</DialogContent>
			</Dialog>
		)

	return (
		<Drawer
			open={open}
			onOpenChange={onOpenChange}
		>
			<DrawerContent className="max-h-[90dvh]">
				<DrawerHeader className="text-left">
					<DrawerTitle>{title}</DrawerTitle>
					<DrawerDescription className={description ? undefined : 'sr-only'}>
						{description ?? title}
					</DrawerDescription>
				</DrawerHeader>
				<div className="overflow-y-auto px-4 pb-2">{children}</div>
				{footer && (
					<DrawerFooter className="pb-[calc(1rem+var(--safe-bottom))]">
						{footer}
					</DrawerFooter>
				)}
			</DrawerContent>
		</Drawer>
	)
}
