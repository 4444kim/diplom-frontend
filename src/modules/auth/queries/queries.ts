import { useQuery } from '@tanstack/react-query'
import { accountQuery } from './keys'

export const useAccount = () => useQuery(accountQuery())
