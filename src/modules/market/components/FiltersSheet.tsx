import { useState } from 'react'
import { ChipGroup } from '@/shared/components/elements/ChipGroup'
import { ResponsiveSheet } from '@/shared/components/elements/ResponsiveSheet'
import { Button } from '@/shared/components/ui/button'
import { Field, FieldGroup, FieldLabel } from '@/shared/components/ui/field'
import { Skeleton } from '@/shared/components/ui/skeleton'
import {
	riskLabels,
	sortOptions,
	type InstrumentFilters,
	type RiskLevel,
	type SortKey,
} from '../lib/filters'
import { useInstrumentFilters } from '../queries/queries'

const ALL = 'all'

interface FiltersSheetProps {
	open: boolean
	onOpenChange: (open: boolean) => void
	filters: InstrumentFilters
	onApply: (patch: {
		sector: string | null
		risk: RiskLevel | null
		sort: SortKey
	}) => void
}

export function FiltersSheet({
	open,
	onOpenChange,
	filters,
	onApply,
}: FiltersSheetProps) {
	const options = useInstrumentFilters()
	const [sector, setSector] = useState(filters.sector ?? ALL)
	const [sort, setSort] = useState<SortKey>(filters.sort)
	const [risk, setRisk] = useState<RiskLevel | typeof ALL>(filters.risk ?? ALL)
	const riskOptions: { value: RiskLevel | typeof ALL; label: string }[] = [
		{ value: ALL, label: 'Любой' },
		...(Object.keys(riskLabels) as RiskLevel[]).map((level) => ({
			value: level,
			label: riskLabels[level],
		})),
	]

	const sectorOptions = [
		{ value: ALL, label: 'Все' },
		...(options.data?.sectors ?? []).map((item) => ({
			value: item,
			label: item,
		})),
	]

	return (
		<ResponsiveSheet
			open={open}
			onOpenChange={onOpenChange}
			title="Фильтры"
			footer={
				<>
					<Button
						variant="outline"
						onClick={() => {
							setSector(ALL)
							setRisk(ALL)
							setSort('ticker')
						}}
					>
						Сбросить
					</Button>
					<Button
						onClick={() => {
							onApply({
								sector: sector === ALL ? null : sector,
								risk: risk === ALL ? null : risk,
								sort,
							})
							onOpenChange(false)
						}}
					>
						Показать
					</Button>
				</>
			}
		>
			<FieldGroup>
				<Field>
					<FieldLabel>Сортировка</FieldLabel>
					<ChipGroup
						label="Сортировка"
						value={sort}
						options={sortOptions}
						onChange={setSort}
					/>
				</Field>
				<Field>
					<FieldLabel>Уровень риска</FieldLabel>
					<ChipGroup
						label="Уровень риска"
						value={risk}
						options={riskOptions}
						onChange={setRisk}
					/>
					<p className="text-xs text-muted-foreground">
						По годовой волатильности: низкий — до 15 %, средний — до 30 %,
						высокий — выше.
					</p>
				</Field>
				<Field>
					<FieldLabel>Сектор</FieldLabel>
					{options.isPending ? (
						<Skeleton className="h-24 w-full" />
					) : (
						<ChipGroup
							label="Сектор"
							value={sector}
							options={sectorOptions}
							onChange={setSector}
						/>
					)}
				</Field>
			</FieldGroup>
		</ResponsiveSheet>
	)
}
