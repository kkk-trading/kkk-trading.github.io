import { useMemo } from "react";
import { EChart } from "../components/EChart";
import { useApi } from "../components/useApi";
import { DIM_LABELS, num, scoreColor, signed } from "../format";
import type { Live as L, LiveQuote, WallRow } from "../types";

const NAMES: Record<string, string> = { "^GSPC": "标普 500", "^NDX": "纳指 100", "^SOX": "费城半导体", "^RUT": "罗素 2000" };
const REGIME: Record<string, string> = { risk_on: "Risk-on", risk_off: "Risk-off", mixed: "混合" };
const POLL_MS = 120_000;

const cls = (v: number | null | undefined) => (v == null ? "" : v > 0 ? "up" : v < 0 ? "down" : "");

// Intraday estimate + key levels. Renders nothing when there is no intraday data for a session newer than the
// latest official (after-close) reading.
export function LiveSection() {
  const { data } = useApi<L>("/api/live", [], POLL_MS);
  if (!data || data.final || data.data.status !== "ok") return null;
  return (
    <>
      <LiveCard l={data} />
      <LevelsCard l={data} />
    </>
  );
}

function Quote({ q }: { q: LiveQuote }) {
  return (
    <div className="stat"><div className="muted small">{NAMES[q.symbol] ?? q.symbol}</div>
      <div className="v">{num(q.price, 2)} <span className={`small ${cls(q.change_pct)}`}>{signed(q.change_pct, 2)}%</span></div></div>
  );
}

function LiveCard({ l }: { l: L }) {
  const d = l.data, s = d.sentiment;
  const prev = d.prev_official;
  const after = d.time >= "16:00";
  const spark = useMemo(() => ({
    animation: false,
    tooltip: { trigger: "axis" },
    grid: { left: 34, right: 10, top: 10, bottom: 22 },
    xAxis: { type: "category", data: l.ticks.map((t) => t.time), axisLabel: { fontSize: 10 } },
    yAxis: { type: "value", scale: true, axisLabel: { fontSize: 10 } },
    series: [{ type: "line", name: "盘中估算", data: l.ticks.map((t) => t.score), showSymbol: l.ticks.length < 3,
               color: "#2f5bea", lineStyle: { width: 1.6 },
               markLine: prev ? { silent: true, symbol: "none", label: { formatter: "昨收", fontSize: 10 }, lineStyle: { color: "#999", type: "dashed" },
                                  data: [{ yAxis: prev.score }] } : undefined }],
  }), [l.ticks, prev]);
  return (
    <section className="card live">
      <div className="row">
        <h2>{after ? "收盘估算" : "盘中估算"} <span className="pill imp2">{d.day.slice(5)} {d.time} ET</span></h2>
        <span className="muted small">每 15 分钟更新（美股交易时段）· 正式读数约 17:50 ET 出</span>
      </div>
      <div className="live-grid">
        <div>
          <div className="score" style={{ color: scoreColor(s.score) }}>{num(s.score)}</div>
          <div className="label">{s.label} · <span className={`pill ${d.regime.overall === "risk_on" ? "on" : d.regime.overall === "risk_off" ? "off" : "neutral"}`}>{REGIME[d.regime.overall]}</span></div>
          {prev && <div className="changes"><span>较 {prev.as_of.slice(5)} 收盘 <b>{signed(s.score - prev.score)}</b>（{num(prev.score)}）</span></div>}
        </div>
        <div><EChart option={spark} height={140} /></div>
      </div>
      <div className="live-dims">
        {Object.entries(s.dimensions).map(([k, v]) => (
          <div key={k} className="live-dim" title={v.held_reason ?? "盘中实时"}>
            <span>{DIM_LABELS[k] ?? k}</span><b style={{ color: scoreColor(v.score) }}>{num(v.score, 0)}</b>
            <span className={`pill ${v.live ? "on" : "missing"}`}>{v.live ? (k === "volume" ? "估算" : "实时") : "沿用收盘"}</span>
          </div>
        ))}
      </div>
      <div className="strip live-strip">
        {d.strip.filter((q) => ["QQQ", "SPY", "^NDX", "^SOX", "SOXX"].includes(q.symbol)).map((q) => <Quote key={q.symbol} q={q} />)}
        <div className="stat"><div className="muted small">VIX</div>
          <div className="v">{num(d.vix.value, 2)} <span className={`small ${cls(d.vix.value != null && d.vix.prev != null ? -(d.vix.value - d.vix.prev) : null)}`}>
            {d.vix.value != null && d.vix.prev != null ? signed(d.vix.value - d.vix.prev, 2) : ""}</span></div></div>
      </div>
      <div className="small">
        股票池（美股 {d.breadth.n} 只）：<b className="up">{d.breadth.up} 涨</b> / <b className="down">{d.breadth.down} 跌</b>，
        平均 <b className={cls(d.breadth.avg_change_pct)}>{signed(d.breadth.avg_change_pct, 2)}%</b>，
        站上 MA50 {num(d.breadth.pct_above_ma50, 0)}% · MA200 {num(d.breadth.pct_above_ma200, 0)}%
      </div>
      <div className="movers small">
        <span>领涨 {d.gainers.map((g) => <a key={g.symbol} href={`#stock/${g.symbol}`}>{g.symbol} <b className="up">{signed(g.change_pct, 1)}%</b></a>)}</span>
        <span>领跌 {d.losers.map((g) => <a key={g.symbol} href={`#stock/${g.symbol}`}>{g.symbol} <b className="down">{signed(g.change_pct, 1)}%</b></a>)}</span>
      </div>
      <p className="muted small">
        「实时」= 用盘中价格重算（Yahoo，美股基本实时）；成交量维按当天已成交量和典型日内分布外推成全天，标「估算」；
        期权 / 信用 / 拥挤三维的数据收盘后才有，沿用上一个收盘值。所以盘中读数和收盘后的正式读数通常差 1–2 分。
        情绪分用 3 年百分位，变化慢，适合看大方向；盘中操作更该看下面的关键位。
      </p>
    </section>
  );
}

function Dist({ v, level }: { v: number | null; level: number | null }) {
  if (level == null) return <>—</>;
  return <>{num(level, level > 1000 ? 0 : 1)} <span className={`muted small`}>{signed(v, 1)}%</span></>;
}

function LevelsCard({ l }: { l: L }) {
  const d = l.data;
  return (
    <section className="card">
      <h2>盘中关键位 <span className="muted small">现价 vs CTA 触发价 / 期权墙（期权墙为上一收盘的持仓）</span></h2>
      <div className="table-scroll"><table className="stocks">
        <thead><tr><th>指数</th><th>现价</th><th>CTA 估算仓位</th><th>若按现价收盘</th><th>下方卖出触发</th><th>上方买入触发</th></tr></thead>
        <tbody>{d.cta.map((c) => (
          <tr key={c.symbol}><td><b>{c.label}</b></td>
            <td>{num(c.price, 0)} <span className={`small ${cls(c.change_pct)}`}>{signed(c.change_pct, 2)}%</span></td>
            <td>{signed(c.exposure_prev, 2)}</td>
            <td><b className={cls(c.exposure_change)}>{signed(c.exposure_if_close_now, 2)}</b> <span className="muted small">({signed(c.exposure_change, 2)})</span></td>
            <td>{c.nearest_sell_trigger ? <><Dist v={c.nearest_sell_trigger.flip_pct} level={c.nearest_sell_trigger.flip_level} /><div className="muted small">{c.nearest_sell_trigger.label}转空</div></> : "—"}</td>
            <td>{c.nearest_buy_trigger ? <><Dist v={c.nearest_buy_trigger.flip_pct} level={c.nearest_buy_trigger.flip_level} /><div className="muted small">{c.nearest_buy_trigger.label}转多</div></> : "—"}</td>
          </tr>
        ))}</tbody>
      </table></div>
      <WallTable rows={d.walls.etfs} title="ETF 期权墙" />
      {d.walls.near.length > 0 && <WallTable rows={d.walls.near} title={`股票池里贴近或穿过期权墙的（±${d.walls.near_pct}% 内）`} />}
      <p className="muted small">
        CTA 触发价 = 今天收盘若越过该价，对应周期的趋势信号变号（模型估算，见「资金流向」页）。「若按现价收盘」= 现价不变收盘时的估算仓位及变化。
        Call 墙常被当作上方阻力、Put 墙当作下方支撑；穿过墙位时做市商对冲可能放大波动。
      </p>
    </section>
  );
}

function WallTable({ rows, title }: { rows: WallRow[]; title: string }) {
  if (!rows.length) return null;
  return (
    <>
      <h3 className="muted small" style={{ marginTop: 12 }}>{title}</h3>
      <div className="table-scroll"><table className="stocks">
        <thead><tr><th>代码</th><th>现价</th><th>Call 墙</th><th>Put 墙</th><th>Max Pain（月度）</th></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.symbol}><td><a href={`#stock/${encodeURIComponent(r.symbol)}`}><b>{r.symbol}</b></a>{r.crossed && <span className="pill off">已穿过</span>}</td>
            <td>{num(r.price, 2)} <span className={`small ${cls(r.change_pct)}`}>{signed(r.change_pct, 2)}%</span></td>
            <td><Dist v={r.call_wall_dist_pct} level={r.call_wall} /></td><td><Dist v={r.put_wall_dist_pct} level={r.put_wall} /></td>
            <td><Dist v={r.max_pain_monthly_dist_pct} level={r.max_pain_monthly} /> <span className="muted small">{r.monthly_expiry?.slice(5)}</span></td></tr>
        ))}</tbody>
      </table></div>
    </>
  );
}
