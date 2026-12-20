import { z } from 'zod'

export const loginSchema = z.object({
	email: z.string().trim().min(1, 'Введите email или логин'),
	password: z.string().min(1, 'Введите пароль'),
})

export const registerSchema = z.object({
	email: z.email('Введите корректный email'),
	password: z
		.string()
		.min(8, 'Минимум 8 символов')
		.regex(/\p{L}/u, 'Добавьте хотя бы одну букву')
		.regex(/\d/, 'Добавьте хотя бы одну цифру'),
})

export const resetSchema = z.object({
	email: z.email('Введите корректный email'),
})

export const DELETE_CONFIRMATION = 'УДАЛИТЬ'

export const deleteAccountSchema = z.object({
	password: z.string().min(1, 'Введите пароль'),
	confirmation: z.literal(
		DELETE_CONFIRMATION,
		`Введите «${DELETE_CONFIRMATION}»`,
	),
})

export type LoginValues = z.infer<typeof loginSchema>
export type ResetValues = z.infer<typeof resetSchema>
export type DeleteAccountValues = z.infer<typeof deleteAccountSchema>
