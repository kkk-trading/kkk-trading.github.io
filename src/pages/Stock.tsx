import { useMemo, useState } from "react";
import { EChart } from "../components/EChart";
import { ErrorBox, Freshness } from "../components/Status";
import { useApi } from "../components/useApi";
import { LAYER_LABELS, num, signed } from "../format";
import type { Chart, StockDetail, Zone } from "../types";
import { FlowCard } from "./FlowParts";
import { InsiderCard, InstCard } from "./SecParts";
import { SmartCard } from "./SmartParts";
import { AttentionCard, EarningsCard, OptionsCard, optionLevels, type Level } from "./StockExtras";

const INTERVALS = [["1d", "日线", 600, 130], ["4h", "4 小时", 700, 120], ["1h", "1 小时", 900, 140]] as const;
const UP = "#2e7d32", DOWN = "#c0392b";
const MA_COLORS = { ma20: "#e6a23c", ma50: "#409eff", ma200: "#9b59b6" };

export function Stock({ symbol }: { symbol: string }) {
  const [iv, setIv] = useState<(typeof INTERVALS)[number][0]>("1d");
  const conf = INTERVALS.find((x) => x[0] === iv)!;
  const { data, error, loading } = useApi<StockDetail>(`/api/stocks/${encodeURIComponent(symbol)}?interval=${iv}&bars=${conf[2]}`, [iv]);

  if (error) return <><Back /><ErrorBox error={error} /></>;
  if (!data) return <><Back /><div className="card muted">加载中…</div></>;
  const s = data.data, ch = data.chart;

  return (
    <>
      <Back />
      <section className="card">
        <div className="row">
          <div>
            <div className="muted small">{s.layer ? LAYER_LABELS[s.layer] ?? s.layer : "基准"} · {ch.tz}</div>
            <div className="stock-head">
              <span className="sym">{symbol}</span>
              <span className="px">{num(s.close, 2)}</span>
              <span className={(s.change_pct ?? 0) >= 0 ? "up" : "down"}>{signed(s.change_pct, 2)}%</span>
            </div>
            <Freshness asOf={data.as_of} computedAt={data.computed_at} />
          </div>
          <div className="seg">{INTERVALS.map(([k, l]) => <button key={k} className={iv === k ? "on" : ""} onClick={() => setIv(k)}>{l}</button>)}</div>
        </div>
        {loading && <div className="muted small">切换中…</div>}
        {ch.bars.length === 0 ? <div className="muted">这个周期还没有数据（1H/4H 只覆盖最近约 2 年，且部分基准没有分时数据）。</div>
          : <PriceChart chart={ch} initial={conf[3]} levels={optionLevels(data.options)} />}
        <p className="muted small">
          K 线已复权。均线：<span style={{ color: MA_COLORS.ma20 }}>MA20</span> / <span style={{ color: MA_COLORS.ma50 }}>MA50</span> / <span style={{ color: MA_COLORS.ma200 }}>MA200</span>（按当前周期计算）。
          阴影 = 支撑（绿）/ 阻力（红）区间：由当前周期最近 250 根 K 线的摆动高低点聚类得出，宽度至少 0.5×ATR。
          {data.options && " 虚线：Call 墙（橙）/ Put 墙（青）/ 月度 Max Pain（灰），来自期权持仓。"}
          {iv !== "1d" && " 分时时间为交易所当地时间。"}
        </p>
      </section>

      <div className="grid2">
        <section className="card">
          <h2>关键位（{INTERVALS.find((x) => x[0] === iv)![1]}）</h2>
          <ZoneTable zones={ch.zones} close={s.close} />
        </section>
        <section className="card">
          <h2>技术指标（日线）</h2>
          <table className="kv"><tbody>
            <KV k="MA20 / 50 / 200" v={`${num(s.ma20, 2)} / ${num(s.ma50, 2)} / ${num(s.ma200, 2)}`} />
            <KV k="距 MA20 / 50 / 200" v={`${signed(s.vs_ma20_pct)}% / ${signed(s.vs_ma50_pct)}% / ${signed(s.vs_ma200_pct)}%`} />
            <KV k="RSI(14)" v={num(s.rsi14, 1)} />
            <KV k="MACD / 信号 / 柱" v={`${num(s.macd.macd, 2)} / ${num(s.macd.signal, 2)} / ${num(s.macd.hist, 2)}`} />
            <KV k="ATR(14)" v={`${num(s.atr14, 2)}（${num(s.atr_pct, 1)}%）`} />
            <KV k="52 周区间" v={`${num(s.low_52w, 2)} – ${num(s.high_52w, 2)}（距高点 ${signed(s.from_52w_high_pct)}%）`} />
            <KV k="涨跌 5 / 20 / 63 日" v={`${signed(s.ret_5d)}% / ${signed(s.ret_20d)}% / ${signed(s.ret_63d)}%`} />
            <KV k="相对强度 63 日" v={`强于 QQQ ${signed(s.rs_vs_qqq_63d)} · 强于同层 ${signed(s.rs_vs_layer_63d)}（百分点）`} />
            <KV k="量比（vs 50 日均量）" v={num(s.vol_ratio_50d, 2)} />
          </tbody></table>
        </section>
      </div>
      {data.options && <OptionsCard o={data.options} />}
      {data.flow && <FlowCard f={data.flow} />}
      {data.smart && <SmartCard d={data.smart} />}
      {data.insider && <InsiderCard d={data.insider} />}
      {data.inst && <InstCard d={data.inst} />}
      <div className="grid2">
        <EarningsCard e={data.earnings} />
        <AttentionCard heat={data.heat} wiki={data.wiki_views} />
      </div>
    </>
  );
}

function Back() {
  return <div className="back"><a href="#stocks">← 股票池</a></div>;
}

function KV({ k, v }: { k: string; v: string }) {
  return <tr><td className="muted">{k}</td><td>{v}</td></tr>;
}

function ZoneTable({ zones, close }: { zones: Zone[]; close: number | null }) {
  if (!zones.length) return <div className="muted">K 线不足，暂无区间。</div>;
  return (
    <table>
      <thead><tr><th>类型</th><th>区间</th><th>距现价</th><th className="hide-sm">触及次数</th><th className="hide-sm">最近触及</th></tr></thead>
      <tbody>
        {zones.filter((z) => z.kind === "resistance").map((z) => <ZoneRow key={`r${z.low}`} z={z} />)}
        <tr className="now"><td colSpan={5}>现价 {num(close, 2)}</td></tr>
        {zones.filter((z) => z.kind === "support").map((z) => <ZoneRow key={`s${z.low}`} z={z} />)}
      </tbody>
    </table>
  );
}

function ZoneRow({ z }: { z: Zone }) {
  return (
    <tr>
      <td><span className={`pill ${z.kind === "resistance" ? "off" : "on"}`}>{z.kind === "resistance" ? "阻力" : "支撑"}</span></td>
      <td>{num(z.low, 2)} – {num(z.high, 2)}</td>
      <td className={z.distance_pct >= 0 ? "up" : "down"}>{signed(z.distance_pct)}%</td>
      <td className="hide-sm">{z.touches}</td>
      <td className="hide-sm muted small">{z.last_touch}</td>
    </tr>
  );
}

function PriceChart({ chart, initial, levels }: { chart: Chart; initial: number; levels: Level[] }) {
  const option = useMemo(() => {
    const t = chart.bars.map((b) => b[0]);
    const n = t.length;
    const o = chart.overlays;
    const shown = window.innerWidth < 720 ? Math.round(initial / 2) : initial; // phones: fewer, wider candles
    const startPct = Math.max(0, 100 - (shown / Math.max(n, 1)) * 100);
    const zoneAreas = chart.zones.map((z) => [
      { yAxis: z.low, itemStyle: { color: z.kind === "resistance" ? "rgba(192,57,43,0.13)" : "rgba(46,125,50,0.13)" } },
      { yAxis: z.high },
    ]);
    const grids = [
      { left: 56, right: 58, top: 12, height: "52%" },
      { left: 56, right: 58, top: "62%", height: "9%" },
      { left: 56, right: 58, top: "74%", height: "9%" },
      { left: 56, right: 58, top: "86%", height: "9%" },
    ];
    const x = (i: number) => ({ type: "category", data: t, gridIndex: i, boundaryGap: true, axisLine: { onZero: false },
      axisLabel: { show: i === 3, fontSize: 10 }, axisTick: { show: false }, splitLine: { show: false } });
    const y = (i: number, extra: object = {}) => ({ gridIndex: i, scale: true, splitNumber: 2, axisLabel: { fontSize: 10 },
      splitLine: { show: i === 0 }, ...extra });
    const line = (name: string, data: (number | null)[], xi: number, color: string, width = 1.2) =>
      ({ name, type: "line", data, xAxisIndex: xi, yAxisIndex: xi, showSymbol: false, lineStyle: { width, color }, itemStyle: { color } });
    const last = chart.bars[n - 1]?.[4];
    return {
      animation: false,
      tooltip: { trigger: "axis", axisPointer: { type: "cross" }, confine: true },
      axisPointer: { link: [{ xAxisIndex: "all" }] },
      legend: { top: 0, right: 16, data: ["MA20", "MA50", "MA200"], textStyle: { fontSize: 11 } },
      grid: grids,
      xAxis: [0, 1, 2, 3].map(x),
      yAxis: [y(0), y(1, { axisLabel: { show: false } }), y(2, { min: 0, max: 100, interval: 50 }), y(3)],
      dataZoom: [{ type: "inside", xAxisIndex: [0, 1, 2, 3], start: startPct, end: 100 },
                 { type: "slider", xAxisIndex: [0, 1, 2, 3], start: startPct, end: 100, height: 14, bottom: 0 }],
      series: [
        { name: "K 线", type: "candlestick", data: chart.bars.map((b) => [b[1], b[4], b[3], b[2]]),
          itemStyle: { color: UP, color0: DOWN, borderColor: UP, borderColor0: DOWN },
          markArea: { silent: true, data: zoneAreas },
          markLine: { silent: true, symbol: "none", data: [
            ...(last == null ? [] : [{ yAxis: last, label: { formatter: last.toFixed(2), fontSize: 10, position: "end" },
                                       lineStyle: { type: "dashed", width: 1, color: "#888" } }]),
            ...levels.map((l) => ({ yAxis: l.y, label: { formatter: l.label, fontSize: 9, position: "insideStartTop", color: l.color },
                                   lineStyle: { type: [6, 4], width: 1.2, color: l.color } })),
          ] } },
        line("MA20", o.ma20, 0, MA_COLORS.ma20),
        line("MA50", o.ma50, 0, MA_COLORS.ma50),
        line("MA200", o.ma200, 0, MA_COLORS.ma200, 1.6),
        { name: "成交量", type: "bar", xAxisIndex: 1, yAxisIndex: 1,
          data: chart.bars.map((b) => ({ value: b[5], itemStyle: { color: b[4] >= b[1] ? "rgba(46,125,50,.55)" : "rgba(192,57,43,.55)" } })) },
        { ...line("RSI", o.rsi14, 2, "#7e57c2"), markLine: { silent: true, symbol: "none", lineStyle: { type: "dotted", color: "#999" }, label: { show: false }, data: [{ yAxis: 30 }, { yAxis: 70 }] } },
        { name: "MACD 柱", type: "bar", xAxisIndex: 3, yAxisIndex: 3,
          data: o.hist.map((v) => ({ value: v, itemStyle: { color: (v ?? 0) >= 0 ? "rgba(46,125,50,.6)" : "rgba(192,57,43,.6)" } })) },
        line("MACD", o.macd, 3, "#e6a23c", 1),
        line("信号", o.signal, 3, "#409eff", 1),
      ],
    };
  }, [chart, initial, levels]);
  return <EChart option={option} height={640} />;
}
