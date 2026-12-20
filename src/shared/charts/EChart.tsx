import type { EChartsCoreOption, EChartsType } from 'echarts/core'
import { useEffect, useRef } from 'react'
import { cn } from '@/shared/lib/cn'
import { Skeleton } from '@/shared/components/ui/skeleton'

interface EChartProps {
	option: EChartsCoreOption
	ariaLabel: string
	className?: string
	/** Индекс точки под перекрестием; null — курсор ушёл с графика. */
	onPointer?: (index: number | null) => void
	/** Новое окно масштаба в процентах ряда. */
	onZoom?: (window: { start: number; end: number }) => void
}

interface AxisPointerEvent {
	dataIndex?: number
	axesInfo?: { value: number | string }[]
}

interface DataZoomEvent {
	start?: number
	end?: number
	batch?: { start: number; end: number }[]
}

export function EChart({
	option,
	ariaLabel,
	className,
	onPointer,
	onZoom,
}: EChartProps) {
	const containerRef = useRef<HTMLDivElement>(null)
	const chartRef = useRef<EChartsType | null>(null)
	const optionRef = useRef(option)
	const pointerRef = useRef(onPointer)
	const zoomRef = useRef(onZoom)

	useEffect(() => {
		pointerRef.current = onPointer
		zoomRef.current = onZoom
	})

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
			chart.on('updateAxisPointer', (event) => {
				const info = (event as AxisPointerEvent).axesInfo?.[0]
				pointerRef.current?.(
					info && typeof info.value === 'number' ? info.value : null,
				)
			})
			chart.getZr().on('globalout', () => pointerRef.current?.(null))
			chart.on('dataZoom', (event) => {
				const zoom = event as DataZoomEvent
				const window = zoom.batch?.[0] ?? zoom
				if (window.start !== undefined && window.end !== undefined)
					zoomRef.current?.({ start: window.start, end: window.end })
			})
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
