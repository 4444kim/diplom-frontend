import type { EChartsCoreOption, EChartsType } from 'echarts/core'
import { useEffect, useRef } from 'react'
import { cn } from '@/shared/lib/cn'
import { Skeleton } from '@/shared/components/ui/skeleton'

interface EChartProps {
	option: EChartsCoreOption
	ariaLabel: string
	className?: string
}

export function EChart({ option, ariaLabel, className }: EChartProps) {
	const containerRef = useRef<HTMLDivElement>(null)
	const chartRef = useRef<EChartsType | null>(null)
	const optionRef = useRef(option)

	useEffect(() => {
		optionRef.current = option
		chartRef.current?.setOption(option, { notMerge: true })
	}, [option])

	useEffect(() => {
		const container = containerRef.current
		if (!container) return
		let disposed = false
		let observer: ResizeObserver | undefined
		void import('./echarts').then(({ echarts }) => {
			if (disposed) return
			const chart = echarts.init(container, undefined, { renderer: 'svg' })
			chartRef.current = chart
			chart.setOption(optionRef.current)
			observer = new ResizeObserver(() => chart.resize())
			observer.observe(container)
		})
		return () => {
			disposed = true
			observer?.disconnect()
			chartRef.current?.dispose()
			chartRef.current = null
		}
	}, [])

	return (
		<div
			role="img"
			aria-label={ariaLabel}
			className={cn('relative h-56 w-full sm:h-64', className)}
		>
			<div
				ref={containerRef}
				className="absolute inset-0"
			/>
			<Skeleton className="absolute inset-0 -z-10" />
		</div>
	)
}
