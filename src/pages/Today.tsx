import { useMemo, useState } from "react";
import { EChart } from "../components/EChart";
import { ErrorBox, Freshness } from "../components/Status";
import { useApi } from "../components/useApi";
import { DIM_LABELS, num, scoreColor, signed } from "../format";
import type { Layer, MarketPoint, Sentiment, SentimentPoint, View } from "../types";

const RANGES = [[90, "3 月"], [365, "1 年"], [365 * 3, "3 年"], [365 * 20, "全部"]] as const;

export function Today() {
  const [days, setDays] = useState<number>(365);
  const latest = useApi<View<Sentiment>>("/api/sentiment/latest");
  const hist = useApi<SentimentPoint[]>(`/api/sentiment/history?days=${days}`, [days]);
  const market = useApi<MarketPoint[]>(`/api/market/history?days=${days}`, [days]);
  const layers = useApi<View<{ layers: Layer[] }>>("/api/layers/latest");

  if (latest.error) return <ErrorBox error={latest.error} />;
  if (!latest.data) return <div className="card muted">加载中…</div>;
  const s = latest.data.data;
  const m = market.data?.[market.data.length - 1];

  return (
    <>
      <section className="card hero">
        <div className="hero-left">
          <div className="muted small">AI 产业链情绪指数（0 恐慌 – 100 贪婪）</div>
          <div className="score" style={{ color: scoreColor(s.score) }}>{num(s.score)}</div>
          <div className="label">{s.label} · <span className="muted">策略倾向：{s.stance}</span></div>
          <div className="changes">
            <span>较前日 <b>{signed(s.change.d1)}</b></span>
            <span>5 日 <b>{signed(s.change.d5)}</b></span>
            <span>20 日 <b>{signed(s.change.d20)}</b></span>
          </div>
          <Freshness asOf={latest.data.as_of} computedAt={latest.data.computed_at} />
        </div>
        <div className="hero-right"><Gauge score={s.score} /></div>
      </section>

      {m && (
        <section className="strip">
          <Stat k="股票池当日" v={`${signed(m.pool_ret_1d as number, 2)}%`} />
          <Stat k="上涨 / 下跌" v={`${num(m.advancers as number, 0)} / ${num(m.decliners as number, 0)}`} />
          <Stat k="站上 MA20 / 50 / 200" v={`${num(m.pct_above_ma20 as number, 0)} / ${num(m.pct_above_ma50 as number, 0)} / ${num(m.pct_above_ma200 as number, 0)}%`} />
          <Stat k="20 日新高 / 新低" v={`${num(m.new_high_20d as number, 0)} / ${num(m.new_low_20d as number, 0)}`} />
          <Stat k="VIX · VIX/VIX3M" v={`${num(m.vix as number, 2)} · ${num(m.vix_vix3m as number, 2)}`} />
        </section>
      )}

      <section className="card">
        <h2>八个维度</h2>
        <div className="dims">
          {Object.entries(s.dimensions).map(([k, d]) => (
            <div key={k} className="dim">
              <div className="dim-head"><span>{DIM_LABELS[k] ?? k}</span><span className="muted small">权重 {Math.round(d.weight * 100)}%</span></div>
              {d.score === null ? <div className="muted small">暂无数据（后续里程碑接入）</div> : (
                <div className="bar"><div style={{ width: `${d.score}%`, background: scoreColor(d.score) }} /><b>{num(d.score, 0)}</b></div>
              )}
            </div>
          ))}
        </div>
        <p className="muted small">方法：每个输入取近 3 年滚动百分位（恐慌类指标反向），按权重加权；缺失维度不计分、权重按比例重新分配。权重为初版示例，未经回测校准。</p>
      </section>

      <section className="card">
        <div className="row"><h2>历史走势</h2>
          <div className="seg">{RANGES.map(([d, l]) => <button key={d} className={d === days ? "on" : ""} onClick={() => setDays(d)}>{l}</button>)}</div>
        </div>
        {hist.error ? <ErrorBox error={hist.error} /> : <HistoryChart points={hist.data ?? []} />}
        {market.data && <BreadthChart points={market.data} />}
      </section>

      {layers.data && (
        <section className="card">
          <h2>产业链分层</h2>
          <table>
            <thead><tr><th>层</th><th>站上 MA50</th><th>20 日涨跌（等权）</th><th className="hide-sm">成分</th></tr></thead>
            <tbody>{layers.data.data.layers.map((l) => (
              <tr key={l.key}><td>{l.label}</td><td>{num(l.pct_above_ma50, 0)}%</td>
                <td className={(l.ret_20d ?? 0) >= 0 ? "up" : "down"}>{signed(l.ret_20d, 1)}%</td>
                <td className="muted small hide-sm">{l.symbols.length} 只：{l.symbols.slice(0, 8).join(" ")}{l.symbols.length > 8 ? " …" : ""}</td></tr>
            ))}</tbody>
          </table>
        </section>
      )}
    </>
  );
}

function Stat({ k, v }: { k: string; v: string }) {
  return <div className="stat"><div className="muted small">{k}</div><div className="v">{v}</div></div>;
}

function Gauge({ score }: { score: number }) {
  const option = useMemo(() => ({
    series: [{
      type: "gauge", min: 0, max: 100, startAngle: 200, endAngle: -20, radius: "95%",
      axisLine: { lineStyle: { width: 14, color: [[0.2, "#c0392b"], [0.4, "#e67e22"], [0.6, "#c9a227"], [0.8, "#7cb342"], [1, "#2e7d32"]] } },
      pointer: { width: 5, length: "60%" }, axisTick: { show: false }, splitLine: { show: false },
      axisLabel: { distance: -32, fontSize: 10, formatter: (v: number) => (v % 20 === 0 ? String(v) : "") },
      detail: { show: false }, data: [{ value: score }],
    }],
  }), [score]);
  return <EChart option={option} height={200} />;
}

function HistoryChart({ points }: { points: SentimentPoint[] }) {
  const option = useMemo(() => ({
    tooltip: { trigger: "axis", valueFormatter: (v: number) => v?.toFixed(1) },
    grid: { left: 40, right: 16, top: 16, bottom: 56 },
    xAxis: { type: "category", data: points.map((p) => p.as_of) },
    yAxis: { type: "value", min: 0, max: 100, splitNumber: 5 },
    dataZoom: [{ type: "inside" }, { type: "slider", height: 18, bottom: 8 }],
    series: [{
      name: "情绪分", type: "line", showSymbol: false, data: points.map((p) => p.score), lineStyle: { width: 2 },
      markArea: { silent: true, data: [
        [{ yAxis: 0, itemStyle: { color: "rgba(192,57,43,0.08)" } }, { yAxis: 20 }],
        [{ yAxis: 80, itemStyle: { color: "rgba(46,125,50,0.08)" } }, { yAxis: 100 }],
      ] },
    }],
  }), [points]);
  return <EChart option={option} height={300} />;
}

function BreadthChart({ points }: { points: MarketPoint[] }) {
  const option = useMemo(() => ({
    tooltip: { trigger: "axis", valueFormatter: (v: number) => (v == null ? "—" : v.toFixed(0) + "%") },
    legend: { top: 0 },
    grid: { left: 40, right: 16, top: 32, bottom: 30 },
    xAxis: { type: "category", data: points.map((p) => p.as_of) },
    yAxis: { type: "value", min: 0, max: 100 },
    dataZoom: [{ type: "inside" }],
    series: (["pct_above_ma20", "pct_above_ma50", "pct_above_ma200"] as const).map((k, i) => ({
      name: ["站上 MA20", "站上 MA50", "站上 MA200"][i], type: "line", showSymbol: false,
      data: points.map((p) => p[k]), lineStyle: { width: i === 2 ? 2 : 1.2 },
    })),
  }), [points]);
  return <><h3 className="muted small">股票池广度（%）</h3><EChart option={option} height={240} /></>;
}
