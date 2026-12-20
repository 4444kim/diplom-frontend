import { useQuery } from '@tanstack/react-query'
import type { RunFilter } from '../lib/status'
import { outcomeQuery, runQuery, runsQuery } from './keys'

export const useRuns = (status: RunFilter) => useQuery(runsQuery(status))

export const useRun = (runId: string) => useQuery(runQuery(runId))

export const useOutcome = (runId: string) => useQuery(outcomeQuery(runId))
