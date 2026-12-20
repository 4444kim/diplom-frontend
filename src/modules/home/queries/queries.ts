import { useQuery } from '@tanstack/react-query'
import { briefQuery, homeQuery } from './keys'

export const useHome = () => useQuery(homeQuery())

export const useDailyBrief = () => useQuery(briefQuery())
