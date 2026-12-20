import { useState } from 'react'
import { ChipGroup } from '@/shared/components/elements/ChipGroup'
import { ResponsiveSheet } from '@/shared/components/elements/ResponsiveSheet'
import { Button } from '@/shared/components/ui/button'
import { Field, FieldGroup, FieldLabel } from '@/shared/components/ui/field'
import { Skeleton } from '@/shared/components/ui/skeleton'
import {
	sortOptions,
	type InstrumentFilters,
	type SortKey,
} from '../lib/filters'
import { useInstrumentFilters } from '../queries/queries'

const ALL = 'all'

interface FiltersSheetProps {
	open: boolean
	onOpenChange: (open: boolean) => void
	filters: InstrumentFilters
	onApply: (patch: { sector: string | null; sort: SortKey }) => void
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
							setSort('ticker')
						}}
					>
						Сбросить
					</Button>
					<Button
						onClick={() => {
							onApply({ sector: sector === ALL ? null : sector, sort })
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
