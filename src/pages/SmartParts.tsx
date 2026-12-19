import { useMemo, useState } from "react";
import { EChart } from "../components/EChart";
import { num, signed } from "../format";
import type { Absorption, EtfFlow, Rally, RallyLabel, ShortInterest, Signal, Smart, SmartMarket, SmartPanel } from "../types";
import { Stat, big } from "./FlowParts";

export const RALLY_LABELS: Record<RallyLabel, string> = {
  accumulation: "机构建仓型", covering: "空头回补型", retail: "散户追涨型", mixed: "混合 / 不明确", none: "未处于明显上涨",
};
const TYPE_KEYS = ["accumulation", "covering", "retail"] as const;
const TYPE_NOTES: Record<(typeof TYPE_KEYS)[number], string> = {
  accumulation: "上涨放量、回调缩量、低点抬高，暗池占比和基金申购同步上升",
  covering: "短期急涨，同时空头持仓明显下降，但没有新的多头资金跟进",
  retail: "散户批发商占比、Call 成交和关注度激增，机构没有同步",
};

export const usd = (v: number | null | undefined) => (v == null ? "—" : (v < 0 ? "−$" : "$") + big(Math.abs(v)));

function mark(ok: boolean | null) {
  return ok == null ? <span className="muted">—</span> : ok ? <span className="up">✓</span> : <span className="down">✗</span>;
}

function fmtVal(s: Signal) {
  if (s.value == null) return "—";
  if (typeof s.value === "string") return s.value;
  if (["etf_flow", "etf_inflow"].includes(s.key)) return usd(s.value);
  return num(s.value, Math.abs(s.value) >= 100 ? 0 : 2);
}

export function SignalList({ sigs, compact }: { sigs: Signal[]; compact?: boolean }) {
  return (
    <table className="stocks signals"><tbody>{sigs.map((s) => (
      compact
        ? <tr key={s.key}><td style={{ width: 18 }}>{mark(s.ok)}</td>
            <td className="small">{s.label} <span className="muted">（{fmtVal(s)}{s.as_of ? ` · ${s.as_of.slice(5)}` : ""}）</span></td></tr>
        : <tr key={s.key}><td style={{ width: 22 }}>{mark(s.ok)}</td><td className="small">{s.label}</td>
            <td className="small" style={{ whiteSpace: "nowrap" }}>{fmtVal(s)}</td>
            <td className="muted small hide-sm" style={{ whiteSpace: "nowrap" }}>{s.as_of?.slice(5) ?? ""}</td></tr>
    ))}</tbody></table>
  );
}

export function RallyBox({ r, title }: { r: Rally; title?: string }) {
  return (
    <div>
      <h3 className="small" style={{ marginBottom: 4 }}>{title ?? "上涨类型"}：<b className={r.label === "none" ? "muted" : ""}>{RALLY_LABELS[r.label]}</b>
        <span className="muted small"> · 距 20 日低点 {signed(r.rally_pct, 1)}%（{r.days_from_low} 个交易日前）</span></h3>
      {r.context && <p className="small" style={{ margin: "0 0 6px" }}>{mark(r.context.ok)} {r.context.label}
        <span className="muted">（暗池占比较 12 周均值 {r.context.value == null ? "—" : signed(Number(r.context.value), 2) + "pt"}{r.context.as_of ? ` · ${r.context.as_of.slice(5)} 周` : ""}）</span>
        <span className="muted"> —— 空头回补型和散户追涨型都缺少这一项，不计入三类得分。</span></p>}
      <div className="grid3 flat">
        {TYPE_KEYS.map((k) => {
          const sc = r.scores[k];
          return (
            <div key={k} className={"rally-type" + (r.label === k ? " sel" : "")}>
              <div><b>{RALLY_LABELS[k]}</b> <span className="muted small">{sc.score == null ? "数据不足" : `${Math.round(sc.score * 100)}% 条件满足`}</span></div>
              <div className="muted small">{TYPE_NOTES[k]}</div>
              <SignalList sigs={r.signals[k]} compact />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SiChart({ h }: { h: ShortInterest["history"] }) {
  const option = useMemo(() => ({
    animation: false,
    tooltip: { trigger: "axis" },
    legend: { top: 0, textStyle: { fontSize: 11 } },
    grid: { left: 52, right: 40, top: 30, bottom: 28 },
    xAxis: { type: "category", data: h.map((x) => x[0]), axisLabel: { fontSize: 10 } },
    yAxis: [{ type: "value", scale: true, axisLabel: { fontSize: 10, formatter: (v: number) => big(v) } },
            { type: "value", scale: true, axisLabel: { fontSize: 10 }, splitLine: { show: false } }],
    series: [
      { name: "空头股数", type: "bar", data: h.map((x) => x[1]), color: "#c0392b", barMaxWidth: 10 },
      { name: "回补天数", type: "line", yAxisIndex: 1, showSymbol: false, data: h.map((x) => x[2]), color: "#2f5bea" },
    ],
  }), [h]);
  return <EChart option={option} height={200} />;
}

export function SmartCard({ d }: { d: Smart }) {
  const si = d.short_interest;
  return (
    <section className="card">
      <h2>空头持仓与上涨类型 <span className="muted small">FINRA 空头持仓（每月两期，结算后约 8 个工作日公布）</span></h2>
      {si ? (
        <>
          <div className="strip">
            <Stat k={`空头股数（${si.date}）`} v={big(si.shares_short)} sub={`较上期 ${signed(si.chg_1, 1)}% · 3 个月 ${signed(si.chg_6, 1)}%`} />
            <Stat k="回补天数" v={num(si.days_to_cover, 1)} sub={`上期 ${num(si.days_to_cover_prev, 1)} · 按近 20 日成交量`} />
            <Stat k="占总股本" v={si.pct_shares != null ? `${num(si.pct_shares, 2)}%` : "—"}
                  sub={si.pct_shares == null ? "ETF、外国发行人 / ADR 不计算" : `上期 ${num(si.pct_shares_prev, 2)}%`} />
            <Stat k="1 年分位" v={num(si.rank_1y, 0)} />
          </div>
          <SiChart h={si.history} />
        </>
      ) : <div className="muted small">FINRA 没有这只代码的空头持仓数据（非美股）。</div>}
      {d.rally && <RallyBox r={d.rally} />}
      <p className="muted small">三种类型都是用公开数据做的代理判断，不是账户身份。各项数据时间不同：价格和期权是最新交易日，
        暗池 / 散户占比晚 2–4 周，空头持仓晚约 2 周；单项不满足很常见，看满足比例和方向。</p>
    </section>
  );
}

// ---- flows page ----------------------------------------------------------------------------------------------
function EtfChart({ e }: { e: EtfFlow }) {
  const h = e.history ?? [];
  const option = useMemo(() => {
    let cum = 0;
    const c = h.map((x) => (cum += x[1] ?? 0));
    return {
      animation: false,
      tooltip: { trigger: "axis", valueFormatter: (v: number) => (v == null ? "—" : `${v >= 0 ? "" : "−"}$${big(Math.abs(v) * 1e6)}`) },
      legend: { top: 0, textStyle: { fontSize: 11 } },
      grid: { left: 52, right: 52, top: 30, bottom: 28 },
      xAxis: { type: "category", data: h.map((x) => x[0]), axisLabel: { fontSize: 10 } },
      yAxis: [{ type: "value", axisLabel: { fontSize: 10, formatter: (v: number) => big(v * 1e6) } },
              { type: "value", axisLabel: { fontSize: 10, formatter: (v: number) => big(v * 1e6) }, splitLine: { show: false } }],
      dataZoom: [{ type: "inside", startValue: Math.max(0, h.length - 120) }],
      series: [
        { name: "每日净申购", type: "bar", color: "#2e7d32", data: h.map((x) => ({ value: x[1], itemStyle: { color: (x[1] ?? 0) >= 0 ? "#2e7d32" : "#c0392b" } })) },
        { name: "累计（右轴）", type: "line", yAxisIndex: 1, showSymbol: false, data: c, color: "#2f5bea" },
      ],
    };
  }, [h]);
  return <EChart option={option} height={240} />;
}

export function EtfFlowCard({ m }: { m: SmartMarket }) {
  const [sel, setSel] = useState("SPY");
  const e = m.etfs.find((x) => x.symbol === sel) ?? m.etfs[0];
  return (
    <section className="card">
      <h2>ETF 资金流 <span className="muted small">净申购 = 份额变化 × 净值 · 数据来自基金发行方 · 点行看走势</span></h2>
      <div className="table-scroll"><table className="stocks">
        <thead><tr><th>ETF</th><th className="hide-sm">数据日</th><th>1 日</th><th>5 日</th><th>20 日</th><th>20 日占规模</th>
          <th className="hide-sm">20 日 3 年分位</th><th className="hide-sm">下跌日净申购（20 日）</th></tr></thead>
        <tbody>{m.etfs.map((x) => (
          <tr key={x.symbol} className={"click" + (x.symbol === e?.symbol ? " sel" : "")} onClick={() => setSel(x.symbol)}>
            <td><b>{x.symbol}</b> <span className="muted small">{x.label}</span></td>
            <td className="hide-sm muted small">{x.date?.slice(5)}</td>
            {x.flow_1d === undefined ? <td colSpan={3} className="muted small">{x.date} 开始存档，还没有历史</td> : <>
              <td className={(x.flow_1d ?? 0) >= 0 ? "up" : "down"}>{usd(x.flow_1d)}</td>
              <td className={(x.flow_5d ?? 0) >= 0 ? "up" : "down"}>{usd(x.flow_5d)}</td>
              <td className={(x.flow_20d ?? 0) >= 0 ? "up" : "down"}><b>{usd(x.flow_20d)}</b></td></>}
            <td>{x.flow_20d_pct_aum != null ? `${signed(x.flow_20d_pct_aum, 2)}%` : "—"}</td>
            <td className="hide-sm">{num(x.flow_20d_rank_3y, 0)}</td>
            <td className="hide-sm">{usd(x.down_day_flow_20d)}</td>
          </tr>
        ))}</tbody>
      </table></div>
      {e && e.history && e.history.length > 1 && <><h3 className="muted small" style={{ marginTop: 10 }}>{e.symbol} {e.label} 每日净申购（{e.source}）</h3><EtfChart e={e} /></>}
      <p className="muted small">State Street（SPY、DIA、11 只行业 SPDR）提供 2006 年以来的每日份额；iShares（IWM、SOXX）和 VanEck（SMH）只公布当天的份额，
        本站从 2026-12-18 开始每天存档，历史会逐日积累。{Object.entries(m.not_collected).map(([k, v]) => `${k}：${v}。`).join("")}
        份额变化通常反映前一交易日的申购赎回指令，可能晚一天。申购赎回由做市商（授权参与人）执行，代表的是 ETF 的净需求，不区分最终买家身份。</p>
    </section>
  );
}

function AbsorbBox({ a }: { a: Absorption }) {
  return (
    <div>
      <p className="small" style={{ marginTop: 0 }}>
        最近一次回调：<b>{a.peak}</b>（{num(a.peak_px, 2)}）→ <b>{a.trough}</b>（{num(a.trough_px, 2)}），跌 <b>{num(a.dd_pct, 1)}%</b>，{a.sessions} 个交易日；
        {a.falling ? <b className="down"> 仍在下跌。</b> : a.rebound && <> 之后 {a.rebound.sessions} 个交易日反弹 {signed(a.rebound.pct, 1)}%，收复跌幅的 {num(a.rebound.retraced_pct, 0)}%
          {a.ongoing ? "，尚未回到前高" : ""}。</>}
      </p>
      <h3 className="small" style={{ marginBottom: 4 }}>下跌阶段谁在承接：<b>{a.passed} / {a.available}</b> 项满足</h3>
      <SignalList sigs={a.checks} />
      {a.venue && <p className="small">成交场所（{a.venue.weeks[0]} 起 {a.venue.weeks.length} 周，对比之前 12 周）：暗池 {signed(a.venue.ats_chg, 2)}pt，
        散户批发商 {signed(a.venue.wholesaler_chg, 2)}pt → <b>{a.venue.reading}</b>。</p>}
      {a.rebound && <p className="small">反弹阶段：成交量是下跌阶段的 {num(a.rebound.volume_vs_decline, 2)} 倍，
        ETF 净申购 {a.rebound.etf_flow == null ? "无数据" : usd(a.rebound.etf_flow)}。</p>}
    </div>
  );
}

export function AbsorbCard({ m }: { m: SmartMarket }) {
  const [i, setI] = useState(0);
  const p: SmartPanel | undefined = m.panels[i];
  if (!p) return null;
  return (
    <section className="card">
      <h2>回调承接与上涨类型 <span className="muted small">回调时谁在接盘：比上涨时谁在买更能说明筹码是否转向长线资金</span></h2>
      <div className="seg" style={{ marginBottom: 10 }}>{m.panels.map((x, j) => (
        <button key={x.symbol} className={j === i ? "on" : ""} onClick={() => setI(j)}>{x.symbol} {x.label}</button>))}</div>
      {p.absorption ? <AbsorbBox a={p.absorption} /> : <p className="muted small">近 80 个交易日没有 3% 以上的回调。</p>}
      {p.rally && <RallyBox r={p.rally} title={`${p.symbol} 当前上涨类型`} />}
      <p className="muted small">理想的「回调承接」：缩量下跌、ETF 有净申购、信用利差不扩大、期货资产管理人加仓、没有恐慌性期限倒挂、暗池占比上升。
        满足的越多，越说明下跌时是长线资金在接。期货持仓每周二统计、周五公布；暗池 / 散户占比晚 2–4 周，最近的回调可能还没有数据。</p>
    </section>
  );
}
