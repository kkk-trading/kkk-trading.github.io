import { useEffect, useRef } from "react";
import * as echarts from "echarts/core";
import { BarChart, CandlestickChart, GaugeChart, LineChart } from "echarts/charts";
import { DataZoomComponent, GridComponent, LegendComponent, MarkAreaComponent, MarkLineComponent,
         TooltipComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";

echarts.use([BarChart, CandlestickChart, GaugeChart, LineChart, DataZoomComponent, GridComponent, LegendComponent,
             MarkAreaComponent, MarkLineComponent, TooltipComponent, CanvasRenderer]);

type Option = Parameters<echarts.ECharts["setOption"]>[0];

export function EChart({ option, height = 280 }: { option: Option; height?: number }) {
  const el = useRef<HTMLDivElement>(null);
  const chart = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    if (!el.current) return;
    const dark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
    chart.current = echarts.init(el.current, dark ? "dark" : undefined, { renderer: "canvas" });
    const ro = new ResizeObserver(() => chart.current?.resize());
    ro.observe(el.current);
    return () => { ro.disconnect(); chart.current?.dispose(); chart.current = null; };
  }, []);

  useEffect(() => {
    chart.current?.setOption({ backgroundColor: "transparent", ...(option as object) }, true);
  }, [option]);

  return <div ref={el} style={{ width: "100%", height }} />;
}
