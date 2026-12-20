import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { InstrumentResponse, Page } from '@/shared/api/contract'
import { errorMessage } from '@/shared/api/errors'
import { marketApi } from '../api/market.api'
import { marketKeys } from './keys'

interface ToggleInput {
	ticker: string
	inWatchlist: boolean
}

const patch = (
	item: InstrumentResponse,
	{ ticker, inWatchlist }: ToggleInput,
) => (item.ticker === ticker ? { ...item, in_watchlist: !inWatchlist } : item)

export function useToggleWatchlist() {
	const queryClient = useQueryClient()
	return useMutation({
		mutationFn: ({ ticker, inWatchlist }: ToggleInput) =>
			inWatchlist
				? marketApi.removeFromWatchlist(ticker)
				: marketApi.addToWatchlist(ticker),
		onMutate: async (input) => {
			await queryClient.cancelQueries({ queryKey: marketKeys.all })
			const snapshot = queryClient.getQueriesData({ queryKey: marketKeys.all })
			queryClient.setQueriesData<Page<InstrumentResponse>>(
				{ queryKey: [...marketKeys.all, 'instruments'] },
				(page) =>
					page && {
						...page,
						data: page.data.map((item) => patch(item, input)),
					},
			)
			queryClient.setQueryData<InstrumentResponse>(
				marketKeys.instrument(input.ticker),
				(item) => item && patch(item, input),
			)
			return { snapshot }
		},
		onSuccess: (_, { inWatchlist }) =>
			toast.success(
				inWatchlist ? 'Удалено из избранного' : 'Добавлено в избранное',
			),
		onError: (error, _, context) => {
			for (const [key, data] of context?.snapshot ?? [])
				queryClient.setQueryData(key, data)
			toast.error(errorMessage(error))
		},
		onSettled: () =>
			queryClient.invalidateQueries({ queryKey: marketKeys.all }),
	})
}
