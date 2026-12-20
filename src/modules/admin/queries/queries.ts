import { useQuery } from '@tanstack/react-query'
import { overviewQuery, usersQuery } from './keys'

export const useAdminOverview = () => useQuery(overviewQuery())

export const useAdminUsers = () => useQuery(usersQuery())
