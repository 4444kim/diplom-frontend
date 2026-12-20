import { z } from 'zod'

export const renameSchema = z.object({
	name: z
		.string()
		.trim()
		.min(1, 'Введите название')
		.max(80, 'Название — до 80 символов'),
})

export type RenameValues = z.infer<typeof renameSchema>
