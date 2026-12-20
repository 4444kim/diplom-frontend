import { BarChart, CandlestickChart, LineChart } from 'echarts/charts'
import {
	AxisPointerComponent,
	DataZoomInsideComponent,
	DataZoomSliderComponent,
	GridComponent,
	MarkAreaComponent,
	MarkLineComponent,
	TooltipComponent,
} from 'echarts/components'
import * as echarts from 'echarts/core'
import { SVGRenderer } from 'echarts/renderers'

echarts.use([
	LineChart,
	BarChart,
	CandlestickChart,
	GridComponent,
	TooltipComponent,
	AxisPointerComponent,
	DataZoomInsideComponent,
	DataZoomSliderComponent,
	MarkLineComponent,
	MarkAreaComponent,
	SVGRenderer,
])

export { echarts }
