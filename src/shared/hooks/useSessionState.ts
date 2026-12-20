import { useCallback, useState } from 'react'

/**
 * Состояние, которое переживает переход между экранами в пределах вкладки.
 * Подходит для незавершённого выбора пользователя; закрытие вкладки его сбрасывает.
 */
export function useSessionState<T>(key: string, initial: T) {
	const storageKey = `investment-dss.ui.${key}`
	const [value, setValue] = useState<T>(() => {
		try {
			const raw = sessionStorage.getItem(storageKey)
			return raw === null ? initial : (JSON.parse(raw) as T)
		} catch {
			return initial
		}
	})
	const update = useCallback(
		(next: T | ((current: T) => T)) => {
			setValue((current) => {
				const resolved =
					typeof next === 'function'
						? (next as (current: T) => T)(current)
						: next
				try {
					sessionStorage.setItem(storageKey, JSON.stringify(resolved))
				} catch {
					// Хранилище недоступно — состояние останется только в памяти.
				}
				return resolved
			})
		},
		[storageKey],
	)
	return [value, update] as const
}
