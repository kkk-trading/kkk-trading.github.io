import { useMemo } from "react";
import { EChart } from "../components/EChart";
import { num, signed } from "../format";
import type { DailyOffex, MixWeek, StockFlow, Unusual } from "../types";

export const MIX_COLORS = { exchange: "#9aa5b1", ats: "#2f5bea", wholesaler: "#e67e22", other: "#16a085" };

export function big(v: number | null | undefined): string {
  if (v === null || v === undefined) return "—";
  const a = Math.abs(v);
  if (a >= 1e9) return (v / 1e9).toFixed(2) + "B";
  if (a >= 1e6) return (v / 1e6).toFixed(1) + "M";
  if (a >= 1e3) return (v / 1e3).toFixed(0) + "K";
  return v.toFixed(0);
}

export function Stat({ k, v, sub }: { k: string; v: string; sub?: string }) {
  return <div className="stat"><div className="muted small">{k}</div><div className="v">{v}</div>{sub && <div className="muted small">{sub}</div>}</div>;
}

// weekly venue mix as stacked bars (shares of consolidated volume)
export function MixChart({ weeks, height = 240 }: { weeks: MixWeek[]; height?: number }) {
  const option = useMemo(() => ({
    animation: false,
    tooltip: { trigger: "axis", valueFormatter: (v: number) => (v == null ? "—" : v.toFixed(1) + "%") },
    legend: { top: 0, itemWidth: 14, itemGap: 8, textStyle: { fontSize: 10.5 } },
    grid: { left: 40, right: 12, top: window.innerWidth < 600 ? 50 : 30, bottom: 28 },
    xAxis: { type: "category", data: weeks.map((w) => w.week), axisLabel: { fontSize: 10 } },
    yAxis: { type: "value", max: 100, axisLabel: { fontSize: 10, formatter: "{value}%" } },
    dataZoom: [{ type: "inside", startValue: Math.max(0, weeks.length - 52) }],
    series: [
      { name: "交易所", key: "exchange_pct", color: MIX_COLORS.exchange },
      { name: "暗池 ATS", key: "ats_pct", color: MIX_COLORS.ats },
      { name: "散户批发商", key: "wholesaler_pct", color: MIX_COLORS.wholesaler },
      { name: "其他场外", key: "otc_other_pct", color: MIX_COLORS.other },
    ].map((s) => ({ name: s.name, type: "bar", stack: "mix", barWidth: "70%", itemStyle: { color: s.color },
                    data: weeks.map((w) => (w as unknown as Record<string, number | null>)[s.key]) })),
  }), [weeks]);
  return <EChart option={option} height={height} />;
}

// daily off-exchange share and off-exchange short-sale share
export function OffexChart({ d, height = 220 }: { d: DailyOffex; height?: number }) {
  const s = d.series ?? [];
  const option = useMemo(() => ({
    animation: false,
    tooltip: { trigger: "axis", valueFormatter: (v: number) => (v == null ? "—" : v.toFixed(1) + "%") },
    legend: { top: 0, textStyle: { fontSize: 11 } },
    grid: { left: 40, right: 12, top: 30, bottom: 28 },
    xAxis: { type: "category", data: s.map((x) => x[0]), axisLabel: { fontSize: 10 } },
    yAxis: { type: "value", scale: true, axisLabel: { fontSize: 10, formatter: "{value}%" } },
    dataZoom: [{ type: "inside" }],
    series: [
      { name: "场外成交占比", type: "line", showSymbol: false, data: s.map((x) => x[1]), lineStyle: { width: 1.4 }, color: MIX_COLORS.ats },
      { name: "场外卖空占比", type: "line", showSymbol: false, data: s.map((x) => x[2]), lineStyle: { width: 1.2 }, color: "#c0392b" },
    ],
  }), [s]);
  return <EChart option={option} height={height} />;
}

export function UnusualTable({ rows, showSymbol }: { rows: Unusual[]; showSymbol?: boolean }) {
  if (!rows.length) return <div className="muted small">没有符合条件的异常期权成交。</div>;
  return (
    <div className="table-scroll"><table className="stocks">
      <thead><tr>{showSymbol && <th>代码</th>}<th>合约</th><th>到期</th><th>成交量</th><th>持仓 OI</th><th>量/OI</th><th>成交额</th>
        <th className="hide-sm">价格</th><th className="hide-sm">IV</th><th className="hide-sm">距现价</th></tr></thead>
      <tbody>{rows.map((u, i) => (
        <tr key={i}>
          {showSymbol && <td><a href={`#stock/${encodeURIComponent(u.symbol ?? "")}`}><b>{u.symbol}</b></a></td>}
          <td><span className={u.cp === "C" ? "up" : "down"}>{u.cp === "C" ? "Call" : "Put"}</span> {u.strike}</td>
          <td>{u.expiry.slice(5)} <span className="muted small">{u.days}天</span></td>
          <td>{big(u.vol)}</td><td>{big(u.oi)}</td><td>{num(u.vol_oi, 1)}×</td><td><b>${big(u.premium)}</b></td>
          <td className="hide-sm">{num(u.price, 2)}</td><td className="hide-sm">{num(u.iv, 0)}%</td>
          <td className="hide-sm">{signed(u.moneyness_pct, 1)}%</td>
        </tr>
      ))}</tbody>
    </table></div>
  );
}

const cmfWord = (v: number | null | undefined) => (v == null ? "" : v > 0.1 ? "偏吸筹" : v < -0.1 ? "偏派发" : "中性");

export function FlowCard({ f }: { f: StockFlow }) {
  const d = f.daily && "date" in f.daily ? (f.daily as DailyOffex) : null;
  const w = f.weekly_summary ?? {};
  const pv = f.price_volume ?? {};
  const o = f.options;
  return (
    <section className="card">
      <h2>资金流向 <span className="muted small">谁在交易：按成交场所拆分（不是按账户身份）</span></h2>
      <div className="strip">
        <Stat k={`暗池 ATS 占比（${w.week?.slice(5) ?? "—"} 周）`} v={w.ats_pct != null ? `${num(w.ats_pct, 1)}%` : "—"}
              sub={w.ats_pct_chg_vs_12w != null ? `较 12 周均值 ${signed(w.ats_pct_chg_vs_12w, 1)}pt` : undefined} />
        <Stat k="散户批发商占比" v={w.wholesaler_pct != null ? `${num(w.wholesaler_pct, 1)}%` : "—"}
              sub={w.wholesaler_pct_chg_vs_12w != null ? `较 12 周均值 ${signed(w.wholesaler_pct_chg_vs_12w, 1)}pt` : undefined} />
        <Stat k={`场外占比（${d?.date.slice(5) ?? "—"}）`} v={d ? `${num(d.offex_pct, 1)}%` : "—"}
              sub={d ? `20 日均 ${num(d.offex_pct_20d, 1)}% · 1 年分位 ${num(d.offex_pct_rank_1y, 0)}` : undefined} />
        <Stat k="场外卖空占比" v={d ? `${num(d.short_pct, 1)}%` : "—"} sub={d ? `1 年分位 ${num(d.short_pct_rank_1y, 0)}` : undefined} />
        <Stat k="CMF-20（量价）" v={`${num(pv.cmf20, 2)} ${cmfWord(pv.cmf20)}`}
              sub={`上涨日成交占 ${num(pv.up_volume_share_20d, 0)}% · 量比 ${num(pv.vol_ratio_20_50, 2)}`} />
      </div>
      {(f.weekly?.length || d) ? (
        <div className="grid2 flat">
          {f.weekly && f.weekly.length > 0 && <div><h3 className="muted small">每周成交量构成（FINRA，晚 2–4 周公布）</h3><MixChart weeks={f.weekly} /></div>}
          {d && <div><h3 className="muted small">每日场外成交占比与场外卖空占比（FINRA Reg SHO）</h3><OffexChart d={d} /></div>}
        </div>
      ) : <div className="muted small">FINRA 只覆盖美国上市的股票和 ETF；非美股只有量价指标。</div>}
      {o && (
        <>
          <h3 className="muted small" style={{ marginTop: 12 }}>
            异常期权成交（{o.as_of}，成交量 &gt; 持仓、成交额 ≥ $25 万、|Delta| 0.05–0.90）· 当日 Call 成交额占 {num(o.call_premium_share, 0)}%
            （Call ${big(o.call_premium)} / Put ${big(o.put_premium)}）
          </h3>
          <UnusualTable rows={o.unusual} />
        </>
      )}
      <p className="muted small">
        暗池 ATS 以机构大单/算法单为主；散户批发商（Citadel Securities、Virtu、G1、Jane Street 等）承接了大部分美股散户市价单，是公开数据里最常用的散户代理；
        其余在交易所成交的量混合了所有人。场外卖空占比主要是做市商对散户买单的卖出，并不等于看空；期权数据看不到买卖方向。
      </p>
    </section>
  );
}
