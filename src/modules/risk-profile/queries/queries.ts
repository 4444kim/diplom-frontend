import { useQuery } from '@tanstack/react-query'
import { currentProfileQuery, profileHistoryQuery } from './keys'

export const useCurrentProfile = () => useQuery(currentProfileQuery())

export const useProfileHistory = () => useQuery(profileHistoryQuery())
