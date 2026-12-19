import { useEffect, useRef } from "react";
import * as echarts from "echarts/core";
import { BarChart, CandlestickChart, GaugeChart, LineChart } from "echarts/charts";
import { DataZoomComponent, GridComponent, LegendComponent, MarkAreaComponent, MarkLineComponent,
         TooltipComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";

echarts.use([BarChart, CandlestickChart, GaugeChart, LineChart, DataZoomComponent, GridComponent, LegendComponent,
             MarkAreaComponent, MarkLineComponent, TooltipComponent, CanvasRenderer]);

type Option = Parameters<echarts.ECharts["setOption"]>[0];

type ClickParams = { dataIndex: number; name: string; seriesName?: string; value?: unknown };

export function EChart({ option, height = 280, onClick }: { option: Option; height?: number; onClick?: (p: ClickParams) => void }) {
  const el = useRef<HTMLDivElement>(null);
  const chart = useRef<echarts.ECharts | null>(null);
  const clickRef = useRef(onClick);
  clickRef.current = onClick;

  useEffect(() => {
    if (!el.current) return;
    const dark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
    chart.current = echarts.init(el.current, dark ? "dark" : undefined, { renderer: "canvas" });
    chart.current.on("click", (p) => clickRef.current?.(p as unknown as ClickParams));
    // clicks anywhere on the plot area (not only on a symbol) -> nearest category index
    chart.current.getZr().on("click", (e) => {
      if (!clickRef.current || e.target) return;
      const c = chart.current;
      if (!c || !c.containPixel("grid", [e.offsetX, e.offsetY])) return;
      const x = c.convertFromPixel({ seriesIndex: 0 }, [e.offsetX, e.offsetY]);
      if (Array.isArray(x) && Number.isFinite(x[0])) clickRef.current({ dataIndex: Math.round(x[0]), name: "" });
    });
    const ro = new ResizeObserver(() => chart.current?.resize());
    ro.observe(el.current);
    return () => { ro.disconnect(); chart.current?.dispose(); chart.current = null; };
  }, []);

  useEffect(() => {
    chart.current?.setOption({ backgroundColor: "transparent", ...(option as object) }, true);
  }, [option]);

  return <div ref={el} style={{ width: "100%", height }} />;
}
