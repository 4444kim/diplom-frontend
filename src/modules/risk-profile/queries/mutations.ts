import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { CreateProfileRequest } from '@/shared/api/contract'
import { profileApi } from '../api/profile.api'
import { profileKeys } from './keys'

export function useCreateProfile() {
	const queryClient = useQueryClient()
	return useMutation({
		mutationFn: (body: CreateProfileRequest) => profileApi.create(body),
		onSuccess: (profile) => {
			queryClient.setQueryData(profileKeys.current(), profile)
			void queryClient.invalidateQueries({ queryKey: profileKeys.history() })
		},
	})
}
