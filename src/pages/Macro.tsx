import { useMemo, useState } from "react";
import { EChart } from "../components/EChart";
import { ErrorBox } from "../components/Status";
import { useApi } from "../components/useApi";
import { num, signed } from "../format";
import type { CalEvent, Calendar, Macro as M, MacroSeries } from "../types";

const RANGES = [[365, "1 年"], [365 * 3, "3 年"], [365 * 10, "10 年"], [365 * 20, "20 年"]] as const;
const COLORS = ["#409eff", "#e6a23c", "#9b59b6", "#2e7d32", "#c0392b"];

// [title, unit, series ids, note]
const PANELS: [string, string, string[], string][] = [
  ["利率", "%", ["fred:DGS2", "fred:DGS10", "fred:DFF", "yahoo:fed_funds_implied"],
    "前月联邦基金期货隐含利率 = 100 − ZQ 价格，反映市场对本月平均政策利率的定价。"],
  ["10Y − 2Y 期限利差", "%", ["fred:T10Y2Y"], "小于 0 = 收益率曲线倒挂。"],
  ["信用利差 OAS", "%", ["fred:BAMLH0A0HYM2", "fred:BAMLC0A0CM"], "高收益债利差快速走阔通常意味着风险偏好下降。FRED 只给最近 3 年，更早的由本站每日归档积累。"],
  ["CCC 级 OAS", "%", ["fred:BAMLH0A3HYC"], "最低评级信用债，对风险最敏感。"],
  ["VIX 期限结构", "", ["cboe:VIX9D", "cboe:VIX", "cboe:VIX3M"], "短端高于长端（倒挂）= 市场为近期风险付出溢价，常见于恐慌阶段。"],
  ["美元指数 DXY", "", ["yahoo:dxy"], ""],
  ["美元广义指数（FRED）", "", ["fred:DTWEXBGS"], "按贸易权重的广义美元指数，周度更新。"],
  ["股票期权 Put/Call", "", ["cboe:PCR_EQUITY", "cboe:PCR_EQUITY~ma10"],
    "Cboe 股票期权成交量 Put/Call（日度与 10 日均）。偏高 = 买保护的多 = 偏恐慌；情绪分「期权情绪」维用 10 日均（反向）。"],
  ["纳指期货持仓（CFTC）", "%", ["cftc:NQ_SPEC_NET_PCT"],
    "Nasdaq-100 E-mini：资产管理人 + 杠杆基金 净多头 / 总持仓。周二数据、周五公布；情绪分「机构拥挤」维使用（按公布日对齐）。"],
  ["WTI 原油", "$", ["yahoo:wti"], "前月期货连续合约。"],
  ["汽油 / 柴油", "$/gal", ["yahoo:gasoline", "yahoo:diesel"], "RBOB 汽油与取暖油（柴油）前月期货。"],
];

function ma(points: [string, number][], n: number): [string, number][] {
  const out: [string, number][] = [];
  let sum = 0;
  points.forEach(([d, v], i) => {
    sum += v;
    if (i >= n) sum -= points[i - n][1];
    if (i >= n - 1) out.push([d, Math.round((sum / n) * 1000) / 1000]);
  });
  return out;
}

function resolve(data: M, id: string): MacroSeries | undefined {
  const [base, fx] = id.split("~");
  const s = data[base];
  if (!s || !fx) return s;
  const n = Number(fx.replace("ma", ""));
  return { ...s, label: `${s.label}（${n} 日均）`, points: ma(s.points, n) };
}

// change over the last n observations
export function change(points: [string, number][], n = 20): number | null {
  if (points.length <= n) return null;
  return points[points.length - 1][1] - points[points.length - 1 - n][1];
}

export function Macro() {
  const [days, setDays] = useState<number>(365 * 3);
  const { data, error } = useApi<M>(`/api/macro?days=${days}`, [days]);
  if (error) return <ErrorBox error={error} />;
  if (!data) return <div className="card muted">加载中…</div>;
  return (
    <>
      <section className="card row">
        <div><h2 style={{ margin: 0 }}>宏观面板</h2><div className="muted small">数值旁为最近 20 个观测的变化</div></div>
        <div className="seg">{RANGES.map(([d, l]) => <button key={d} className={d === days ? "on" : ""} onClick={() => setDays(d)}>{l}</button>)}</div>
      </section>
      <CalendarCard />
      <div className="grid2">
        {PANELS.map(([title, unit, ids, note]) => {
          const series = ids.map((id) => resolve(data, id)).filter(Boolean) as MacroSeries[];
          if (!series.length) return null;
          return <Panel key={title} title={title} unit={unit} series={series} note={note} />;
        })}
      </div>
    </>
  );
}

function Panel({ title, unit, series, note }: { title: string; unit: string; series: MacroSeries[]; note: string }) {
  const option = useMemo(() => ({
    animation: false,
    tooltip: { trigger: "axis", valueFormatter: (v: number) => (v == null ? "—" : v.toFixed(2)) },
    grid: { left: 44, right: 12, top: 12, bottom: 24 },
    xAxis: { type: "time", axisLabel: { fontSize: 10 } },
    yAxis: { type: "value", scale: true, axisLabel: { fontSize: 10 } },
    dataZoom: [{ type: "inside" }],
    series: series.map((s, i) => ({ name: s.label, type: "line", showSymbol: false, data: s.points,
      lineStyle: { width: 1.4, color: COLORS[i] }, itemStyle: { color: COLORS[i] } })),
  }), [series]);
  return (
    <section className="card">
      <h2>{title}</h2>
      <div className="chips">
        {series.map((s, i) => {
          const last = s.points.at(-1)?.[1] ?? null;
          const ch = change(s.points);
          return (
            <span key={s.label} className="chip">
              <i style={{ background: COLORS[i] }} />{s.label} <b>{num(last, 2)}{unit === "%" ? "%" : ""}</b>
              <span className="muted small"> {signed(ch, 2)}</span>
              <span className="muted small"> · {s.last}</span>
            </span>
          );
        })}
      </div>
      <EChart option={option} height={200} />
      {note && <p className="muted small">{note}</p>}
    </section>
  );
}

const KIND: Record<string, string> = { fomc: "美联储", bea: "BEA", bls: "BLS", earnings: "财报" };
const TIMING: Record<string, string> = { before_open: "盘前", after_close: "盘后", during: "盘中", unknown: "" };

export function EventList({ events }: { events: CalEvent[] }) {
  const today = new Date().toISOString().slice(0, 10);
  return (
    <table className="events"><tbody>
      {events.map((e, i) => (
        <tr key={i} className={e.date < today ? "past" : e.date === today ? "today" : ""}>
          <td className="nowrap">{e.date.slice(5)} <span className="muted small">{["日", "一", "二", "三", "四", "五", "六"][new Date(e.date + "T12:00:00Z").getUTCDay()]}</span></td>
          <td className="nowrap muted small">{e.kind === "earnings" ? TIMING[e.timing ?? "unknown"] : e.time ? `${e.time} ET` : ""}</td>
          <td>
            <span className={`pill imp${e.importance}`}>{KIND[e.kind] ?? e.kind}</span>{" "}
            {e.symbol ? <a href={`#stock/${e.symbol}`}>{e.title}</a> : <span title={e.detail}>{e.title}</span>}
            {e.implied_move_pct != null && <span className="muted small"> · 期权隐含 ±{num(e.implied_move_pct, 1)}%</span>}
          </td>
        </tr>
      ))}
    </tbody></table>
  );
}

function CalendarCard() {
  const { data, error } = useApi<{ data: Calendar }>("/api/calendar");
  if (error || !data) return null;
  const evs = data.data.events;
  const macro = evs.filter((e) => e.kind !== "earnings");
  const earn = evs.filter((e) => e.kind === "earnings");
  return (
    <div className="grid2">
      <section className="card">
        <h2>宏观日历 <span className="muted small">过去 7 天 + 未来 75 天</span></h2>
        {macro.length ? <EventList events={macro} /> : <div className="muted small">暂无</div>}
        <p className="muted small">来源：美联储 FOMC 日程、BEA 发布日历。CPI / 非农（BLS）需要在后端配置联系方式后才会出现。</p>
      </section>
      <section className="card">
        <h2>股票池财报 <span className="muted small">未来 45 天</span></h2>
        {earn.length ? <EventList events={earn} /> : <div className="muted small">暂无</div>}
        <p className="muted small">日期来自 Yahoo，未正式公布前可能是估计值。「期权隐含」= 财报后第一个到期日的平值跨式价格 / 股价。</p>
      </section>
    </div>
  );
}
