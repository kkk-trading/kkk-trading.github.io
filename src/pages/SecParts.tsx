import { useMemo } from "react";
import { EChart } from "../components/EChart";
import { num, signed } from "../format";
import type { Insider, InsiderTx, InsiderTxSym, Inst, InstMover } from "../types";
import { Stat, big } from "./FlowParts";

const usd = (v: number | null | undefined) => (v == null ? "—" : "$" + big(v));

function roles(r: string[]) {
  return r.length ? r.join(" / ") : "—";
}

export function InsiderTable({ rows, showSymbol }: { rows: (InsiderTx | InsiderTxSym)[]; showSymbol?: boolean }) {
  if (!rows.length) return <div className="muted small">没有记录。</div>;
  return (
    <div className="table-scroll"><table className="stocks">
      <thead><tr>{showSymbol && <th>代码</th>}<th>交易日</th><th>人员</th><th>类型</th><th>股数</th><th>均价</th><th>金额</th>
        <th className="hide-sm">交易后持股</th><th className="hide-sm">申报日</th></tr></thead>
      <tbody>{rows.map((t, i) => (
        <tr key={i}>
          {showSymbol && <td><a href={`#stock/${encodeURIComponent((t as InsiderTxSym).symbol)}`}><b>{(t as InsiderTxSym).symbol}</b></a></td>}
          <td>{t.date.slice(2)}</td>
          <td><span className="small">{t.owner}{(t.n_owners ?? 1) > 1 && <span className="muted"> 等 {t.n_owners} 人联合申报</span>}</span>
            <div className="muted small">{roles(t.roles)}{t.amendment && " · 更正申报"}</div></td>
          <td><span className={t.code === "P" ? "up" : t.code === "S" ? "down" : "muted"}>{t.label}</span>
            {t.code === "S" && <div className="muted small">{t.plan_10b5_1 ? "申报含 10b5-1 计划" : "非计划"}</div>}</td>
          <td>{big(t.shares)}</td><td>{t.price ? num(t.price, 2) : "—"}</td><td><b>{usd(t.value)}</b></td>
          <td className="hide-sm">{big(t.owned_after)}{t.direct === "I" && <span className="muted small"> 间接</span>}</td>
          <td className="hide-sm muted small">{t.filed?.slice(5)}</td>
        </tr>
      ))}</tbody>
    </table></div>
  );
}

function InsiderChart({ m }: { m: Insider["monthly"] }) {
  const option = useMemo(() => ({
    animation: false,
    tooltip: { trigger: "axis", valueFormatter: (v: number) => usd(Math.abs(v)) },
    legend: { top: 0, textStyle: { fontSize: 11 } },
    grid: { left: 52, right: 12, top: 30, bottom: 28 },
    xAxis: { type: "category", data: m.map((x) => x.month), axisLabel: { fontSize: 10 } },
    yAxis: { type: "value", axisLabel: { fontSize: 10, formatter: (v: number) => big(Math.abs(v)) } },
    series: [
      { name: "公开市场买入", type: "bar", stack: "x", color: "#2e7d32", data: m.map((x) => x.buy) },
      { name: "公开市场卖出", type: "bar", stack: "x", color: "#c0392b", data: m.map((x) => (x.sell == null ? null : -x.sell)) },
    ],
  }), [m]);
  return <EChart option={option} height={200} />;
}

export function InsiderCard({ d }: { d: Insider }) {
  const w30 = d.windows["30"], w90 = d.windows["90"], w365 = d.windows["365"];
  return (
    <section className="card">
      <h2>内部人交易 <span className="muted small">SEC Form 4 · 交易后 2 个工作日内申报 · 截至 {d.as_of}</span></h2>
      {d.cluster_buy_30d && <div className="good small">
        近 30 天有 {w30.buy_insiders} 位内部人在公开市场买入（集体买入），历史上这是内部人数据里信号最强的一类。</div>}
      <div className="strip">
        <Stat k="近 90 天公开市场买入" v={usd(w90.buy_value)} sub={`${w90.buy_insiders} 人 · ${w90.buy_count} 笔`} />
        <Stat k="近 90 天非计划卖出" v={usd(w90.sell_value_discretionary)} sub={`另有 10b5-1 计划卖出 ${usd(w90.sell_value_planned)}`} />
        <Stat k="近 90 天净额" v={w90.net_value == null ? "—" : (w90.net_value >= 0 ? "+" : "−") + usd(Math.abs(w90.net_value))}
              sub={`${w90.sell_insiders} 人卖出`} />
        <Stat k="近 1 年买入 / 卖出" v={`${usd(w365.buy_value)} / ${usd(w365.sell_value)}`}
              sub={d.last_buy ? `最近一次买入 ${d.last_buy.date}` : "近 1 年没有公开市场买入"} />
      </div>
      {d.monthly.length > 0 && <InsiderChart m={d.monthly} />}
      <h3 className="muted small" style={{ marginTop: 8 }}>最近交易（公开市场买卖，以及 ≥ $100 万的授予/行权等）</h3>
      <InsiderTable rows={d.recent.slice(0, 15)} />
      <p className="muted small">只有「公开市场买入 / 卖出」（代码 P / S）计入统计；授予、行权、缴税扣股、赠与不代表看法。
        10b5-1 计划卖出是提前数月设定的定时卖出，信息量低；内部人自掏腰包的公开市场买入最值得关注。
        「申报含 10b5-1 计划」是整份申报的勾选项：表示其中至少一笔按计划执行，不一定每笔都是。更正申报（4/A）会替换原申报中同一人同日同类交易。
        外国发行人（如 TSM、ASML、ARM）不提交 Form 4。</p>
    </section>
  );
}

function Movers({ title, rows }: { title: string; rows: InstMover[] }) {
  return (
    <div>
      <h3 className="muted small">{title}</h3>
      {rows.length ? <div className="table-scroll"><table className="stocks"><tbody>{rows.map((m, i) => (
        <tr key={i}><td className="small">{m.name}{m.status !== "changed" && <span className="muted small"> {m.status === "new" ? "新建仓" : "清仓"}</span>}</td>
          <td className={(m.chg_shares ?? 0) >= 0 ? "up" : "down"} style={{ whiteSpace: "nowrap" }}>{(m.chg_shares ?? 0) >= 0 ? "+" : "−"}{big(Math.abs(m.chg_shares ?? 0))}</td>
          <td className="muted small hide-sm">{usd(m.chg_value_now == null ? null : Math.abs(m.chg_value_now))}</td></tr>
      ))}</tbody></table></div> : <div className="muted small">—</div>}
    </div>
  );
}

export function InstCard({ d }: { d: Inst }) {
  return (
    <section className="card">
      <h2>机构持仓 <span className="muted small">SEC 13F · {d.period} 季末持仓 vs {d.prev_period ?? "—"} · 季末后 45 天内申报</span></h2>
      <div className="strip">
        <Stat k="持有机构数" v={String(d.holders)} sub={d.holders_chg != null ? `较上季 ${d.holders_chg >= 0 ? "+" : ""}${d.holders_chg}` : undefined} />
        <Stat k="13F 合计持股变化" v={d.shares_chg_pct != null ? `${signed(d.shares_chg_pct, 1)}%` : "—"} sub={`合计 ${big(d.shares)} 股`} />
        <Stat k="加仓 / 减仓机构" v={d.increased != null ? `${d.increased} / ${d.decreased}` : "—"} />
        <Stat k="新建仓 / 清仓" v={d.new_positions != null ? `${d.new_positions} / ${d.closed_positions}` : "—"} />
      </div>
      <div className="grid2 flat">
        <Movers title="加仓最多（股数，金额按现价）" rows={d.top_buyers} />
        <Movers title="减仓最多（股数，金额按现价）" rows={d.top_sellers} />
      </div>
      <h3 className="muted small" style={{ marginTop: 8 }}>前十五大 13F 持有人</h3>
      <div className="table-scroll"><table className="stocks">
        <thead><tr><th>机构</th><th>持股</th><th className="hide-sm">现价市值</th><th className="hide-sm">占 13F 合计</th><th>较上季</th></tr></thead>
        <tbody>{d.top_holders.map((h, i) => (
          <tr key={i}><td className="small">{h.name}</td><td>{big(h.shares)}</td><td className="hide-sm">{usd(h.value_now)}</td>
            <td className="hide-sm">{num(h.pct_of_13f, 1)}%</td>
            <td>{h.new ? <span className="up">新建仓</span> : h.not_comparable ? <span className="muted small">上季无可用申报</span> : h.chg_pct == null ? "—" : <span className={h.chg_pct >= 0 ? "up" : "down"}>{signed(h.chg_pct, 1)}%</span>}</td></tr>
        ))}</tbody>
      </table></div>
      <p className="muted small">13F 只覆盖管理美股资产超过 1 亿美元的机构，只报多头（不含空头和大部分衍生品），而且晚 45 天——看的是上个季度末的仓位，不是现在。
        指数基金公司（Vanguard、BlackRock 等）的变化多是被动申赎。季度变化只在两个季度都有可用申报的机构之间比较
        {d.not_comparable != null && <>（本股有 {d.not_comparable} 家机构只在一个季度有可用申报，未计入变化：迟交、换 CIK，或 SEC 数据包里该申报残缺）</>}。按 CUSIP {d.cusip}（{d.issuer}）汇总，同一机构多份申报合并；金额按最新收盘价计算。</p>
    </section>
  );
}
