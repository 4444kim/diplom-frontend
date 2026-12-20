import { useQuery } from '@tanstack/react-query'
import { dataSourcesQuery, modelInfoQuery } from './keys'

export const useDataSources = () => useQuery(dataSourcesQuery())

export const useModelInfo = () => useQuery(modelInfoQuery())
