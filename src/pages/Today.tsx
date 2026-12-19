import { useMemo, useState } from "react";
import { EChart } from "../components/EChart";
import { ErrorBox, Freshness } from "../components/Status";
import { useApi } from "../components/useApi";
import { DIM_LABELS, LAYER_LABELS, num, scoreColor, signed } from "../format";
import type { Calendar, Dimension, Heat, MarketPoint, SentimentAt, SentimentPoint } from "../types";
import { LiveSection } from "./Live";
import { EventList } from "./Macro";

const RANGES = [[90, "3 月"], [365, "1 年"], [365 * 3, "3 年"], [365 * 20, "全部"]] as const;
const LATEST = "9999-12-31";

// selected day lives in the hash: #today/2026-12-17
function dayFromHash(): string | null {
  const m = window.location.hash.match(/^#today\/(\d{4}-\d{2}-\d{2})$/);
  return m ? m[1] : null;
}
function goDay(d: string | null) {
  window.location.hash = d ? `today/${d}` : "today";
}

export function Today({ day }: { day?: string }) {
  const [days, setDays] = useState<number>(365);
  const sel = day ?? dayFromHash();
  const at = useApi<SentimentAt>(`/api/sentiment/at?date=${sel ?? LATEST}`, [sel]);
  const hist = useApi<SentimentPoint[]>(`/api/sentiment/history?days=${days}`, [days]);
  const market = useApi<MarketPoint[]>(`/api/market/history?days=${days}`, [days]);

  if (at.error) return <ErrorBox error={at.error} />;
  if (!at.data) return <div className="card muted">加载中…</div>;
  const a = at.data, s = a.sentiment, m = a.market;
  const isLatest = a.as_of === a.range.last;

  return (
    <>
      <section className="card daybar">
        <button disabled={!a.prev.d1} onClick={() => goDay(a.prev.d1)}>◀ 前一交易日</button>
        <input type="date" value={a.as_of} min={a.range.first} max={a.range.last}
               onChange={(e) => e.target.value && goDay(e.target.value)} />
        <button disabled={!a.next} onClick={() => goDay(a.next)}>后一交易日 ▶</button>
        {!isLatest && <button className="primary" onClick={() => goDay(null)}>回到最新</button>}
        <span className="muted small">{isLatest ? "最新读数" : `历史读数（${a.as_of}）`} · 也可以点下方历史走势图跳到某一天</span>
      </section>

      {isLatest && <LiveSection />}

      <section className="card hero">
        <div className="hero-left">
          <div className="muted small">AI 产业链情绪指数（0 恐慌 – 100 贪婪）· {a.as_of}</div>
          <div className="score" style={{ color: scoreColor(s.score) }}>{num(s.score)}</div>
          <div className="label">{s.label} · <span className="muted">策略倾向：{s.stance}</span></div>
          <div className="changes">
            <span>较前日 <b>{signed(s.change.d1)}</b></span>
            <span>5 日 <b>{signed(s.change.d5)}</b></span>
            <span>20 日 <b>{signed(s.change.d20)}</b></span>
          </div>
          {isLatest ? <Freshness asOf={a.as_of} /> : <span className="fresh">这是 {a.as_of} 收盘后的读数</span>}
        </div>
        <div className="hero-right"><Gauge score={s.score} /></div>
      </section>

      <section className="card explain">
        <h2>解读 <span className="muted small">规则生成，非 AI 撰写</span></h2>
        <ul>{a.explain.map((t, i) => <li key={i}>{t}</li>)}</ul>
        {a.regime && <div className="small">当天市场环境：<a href="#regime"><b>{({ risk_on: "偏进攻", risk_off: "偏防守", mixed: "信号分歧" })[a.regime.overall]}</b></a>（偏进攻 {a.regime.risk_on} 项 · 偏防守 {a.regime.risk_off} 项）</div>}
      </section>

      {Object.keys(m).length > 0 && (
        <section className="strip">
          <Stat k="股票池当日" v={`${signed(m.pool_ret_1d, 2)}%`} />
          <Stat k="上涨 / 下跌" v={`${num(m.advancers, 0)} / ${num(m.decliners, 0)}`} />
          <Stat k="站上 MA20 / 50 / 200" v={`${num(m.pct_above_ma20, 0)} / ${num(m.pct_above_ma50, 0)} / ${num(m.pct_above_ma200, 0)}%`} />
          <Stat k="20 日新高 / 新低" v={`${num(m.new_high_20d, 0)} / ${num(m.new_low_20d, 0)}`} />
          <Stat k="VIX · 股票 PCR(10日)" v={`${num(m.vix, 2)} · ${num(m.pcr_equity_10d, 2)}`} />
        </section>
      )}

      <section className="card">
        <h2>八个维度 <span className="muted small">点开看每个输入的原始值和近 3 年百分位</span></h2>
        <div className="dims">
          {Object.entries(s.dimensions).map(([k, d]) => <Dim key={k} k={k} d={d} />)}
        </div>
        <p className="muted small">方法：每个输入取近 3 年滚动百分位（恐慌类指标反向），按权重加权；缺失维度不计分、权重按比例重新分配。权重为初版示例，未经回测校准。</p>
      </section>

      <section className="card">
        <div className="row"><h2>历史走势 <span className="muted small">点图跳到那一天</span></h2>
          <div className="seg">{RANGES.map(([d, l]) => <button key={d} className={d === days ? "on" : ""} onClick={() => setDays(d)}>{l}</button>)}</div>
        </div>
        {hist.error ? <ErrorBox error={hist.error} /> : <HistoryChart points={hist.data ?? []} selected={a.as_of} onPick={goDay} />}
        {market.data && <BreadthChart points={market.data} />}
      </section>

      <section className="card">
        <h2>产业链分层 <span className="muted small">{a.as_of}</span></h2>
        <table>
          <thead><tr><th>层</th><th>站上 MA50</th><th>20 日涨跌（等权）</th></tr></thead>
          <tbody>{a.layers.map((l) => (
            <tr key={l.key}><td>{LAYER_LABELS[l.key] ?? l.label}</td><td>{num(l.pct_above_ma50, 0)}%</td>
              <td className={(l.ret_20d ?? 0) >= 0 ? "up" : "down"}>{signed(l.ret_20d, 1)}%</td></tr>
          ))}</tbody>
        </table>
      </section>

      {isLatest && (
        <div className="grid2">
          <UpcomingCard />
          <HeatCard />
        </div>
      )}
    </>
  );
}

function Dim({ k, d }: { k: string; d: Dimension }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="dim">
      <div className="dim-head click" onClick={() => setOpen(!open)}>
        <span>{open ? "▾" : "▸"} {DIM_LABELS[k] ?? k}</span><span className="muted small">权重 {Math.round(d.weight * 100)}%</span>
      </div>
      {d.score === null ? <div className="muted small">暂无数据</div> : (
        <div className="bar"><div style={{ width: `${d.score}%`, background: scoreColor(d.score) }} /><b>{num(d.score, 0)}</b></div>
      )}
      {open && d.detail && (
        <table className="inputs"><tbody>
          {d.detail.map((x) => (
            <tr key={x.key}>
              <td>{x.label}{x.fear_inverted && <span className="muted small">（反向）</span>}</td>
              <td>{num(x.value, Math.abs(x.value ?? 0) >= 100 ? 0 : 2)}</td>
              <td className="muted small">{x.pct === null ? "—" : `${num(x.pct, 0)} 百分位`}</td>
            </tr>
          ))}
        </tbody></table>
      )}
    </div>
  );
}

function UpcomingCard() {
  const { data } = useApi<{ data: Calendar }>("/api/calendar");
  const today = new Date().toISOString().slice(0, 10);
  const evs = (data?.data.events ?? []).filter((e) => e.date >= today).slice(0, 10);
  return (
    <section className="card">
      <h2>未来事件 <a className="small" href="#macro">全部 →</a></h2>
      {evs.length ? <EventList events={evs} /> : <div className="muted small">暂无</div>}
    </section>
  );
}

function HeatCard() {
  const { data } = useApi<{ data: Heat }>("/api/heat");
  if (!data) return <section className="card muted">散户热度加载中…</section>;
  const rows = data.data.rows;
  const reddit = rows.filter((r) => r.reddit_mentions).sort((a, b) => (b.reddit_mentions ?? 0) - (a.reddit_mentions ?? 0)).slice(0, 6);
  const wiki = rows.filter((r) => r.wiki_attention_ratio).sort((a, b) => (b.wiki_attention_ratio ?? 0) - (a.wiki_attention_ratio ?? 0)).slice(0, 6);
  return (
    <section className="card">
      <h2>散户热度</h2>
      <div className="muted small">Reddit 提及最多（ApeWisdom，{data.data.reddit_as_of}）</div>
      <div className="chips">{reddit.map((r) => (
        <a key={r.symbol} className="chip" href={`#stock/${r.symbol}`}>{r.symbol} <b>{r.reddit_mentions}</b>
          <span className={(r.reddit_mentions_change_pct ?? 0) >= 0 ? "up small" : "down small"}> {signed(r.reddit_mentions_change_pct, 0)}%</span></a>
      ))}</div>
      <div className="muted small" style={{ marginTop: 8 }}>维基百科关注度飙升（近 7 日均值 / 前 90 日中位数）</div>
      <div className="chips">{wiki.map((r) => (
        <a key={r.symbol} className="chip" href={`#stock/${r.symbol}`}>{r.symbol} <b>{num(r.wiki_attention_ratio, 2)}×</b></a>
      ))}</div>
    </section>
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

function HistoryChart({ points, selected, onPick }: { points: SentimentPoint[]; selected: string; onPick: (d: string) => void }) {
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
      markLine: { silent: true, symbol: "none", label: { show: false }, lineStyle: { color: "#2f5bea", type: "dashed" },
                  data: points.some((p) => p.as_of === selected) ? [{ xAxis: selected }] : [] },
    }],
  }), [points, selected]);
  return <EChart option={option} height={300} onClick={(p) => { const d = points[p.dataIndex]?.as_of; if (d) onPick(d); }} />;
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
