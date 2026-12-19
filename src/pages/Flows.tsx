import { useMemo, useState } from "react";
import { EChart } from "../components/EChart";
import { ErrorBox } from "../components/Status";
import { useApi } from "../components/useApi";
import { LAYER_LABELS, num, signed } from "../format";
import type { CftcBlock, Cta, FlowMarket, FlowRow, View } from "../types";
import { MixChart, OffexChart, Stat, UnusualTable, big } from "./FlowParts";
import { InsiderTable } from "./SecParts";
import { AbsorbCard, EtfFlowCard, RALLY_LABELS } from "./SmartParts";

export function Flows() {
  const { data, error } = useApi<View<FlowMarket>>("/api/flows");
  if (error) return <ErrorBox error={error} />;
  if (!data) return <div className="card muted">加载中…</div>;
  const m = data.data;
  return (
    <>
      <section className="card">
        <h2 style={{ margin: 0 }}>资金流向 <span className="muted small">数据截至 {data.as_of}</span></h2>
        <p className="small" style={{ marginBottom: 0 }}>
          没有任何公开数据能把成交量直接标成「机构 / 散户 / CTA」。本页把能公开验证的线索放在一起，每项都注明来源和滞后：
          <b>期货持仓</b>（CFTC 按交易者类别，周度）、<b>CTA 模型估算</b>（趋势跟踪模型，不是实际持仓）、
          <b>成交场所</b>（FINRA：暗池≈机构，散户批发商≈散户，日度/周度）、<b>异常期权</b>（Cboe，日度）、
          <b>内部人交易</b>（SEC Form 4，2 个工作日）、<b>机构持仓</b>（SEC 13F，季度，晚 45 天）、
          <b>ETF 申购赎回</b>（基金发行方，日度）、<b>空头持仓</b>（FINRA，每月两期）。最上面把这些线索合成「回调时谁在承接」和「上涨属于哪一类」。
        </p>
      </section>
      {m.smart && <AbsorbCard m={m.smart} />}
      {m.smart && <EtfFlowCard m={m.smart} />}
      <CtaCard cta={m.cta} check={m.cta_check} params={m.cta_params} />
      <CftcCard blocks={m.cftc} />
      <VenueCard m={m} />
      <section className="card">
        <h2>异常期权成交 <span className="muted small">股票池 + 指数 ETF · 按成交额排序</span></h2>
        <UnusualTable rows={m.unusual.slice(0, 25)} showSymbol />
        <p className="muted small">条件：当日成交量 &gt; 前一日持仓（多为新开仓）、≥ 500 张、成交额 ≥ $25 万、|Delta| 在 0.05–0.90（排除深度实值的替代持股/结构化交易和极度虚值的彩票单）。数据没有成交方向，无法区分买入还是卖出，需结合价格位置判断。
          {m.options_stale.length > 0 && <> Cboe 有 {m.options_stale.length} 只代码的期权数据超过 3 天没更新，已排除：{m.options_stale.join("、")}。</>}</p>
      </section>
      {m.insider_buys && (
        <section className="card">
          <h2>内部人交易 <span className="muted small">SEC Form 4 · 股票池</span></h2>
          <h3 className="muted small">近 60 天公开市场买入（内部人自掏腰包）</h3>
          <InsiderTable rows={m.insider_buys} showSymbol />
          <h3 className="muted small" style={{ marginTop: 12 }}>近 30 天大额非计划卖出（≥ $100 万，不含 10b5-1 预设计划）</h3>
          <InsiderTable rows={m.insider_sells ?? []} showSymbol />
          <p className="muted small">科技股内部人以卖出为主（薪酬多为股票），单看卖出意义有限；公开市场买入少见，多人在 30 天内集中买入（集体买入）最值得留意。</p>
        </section>
      )}
      <Leaders rows={m.rows} />
    </>
  );
}

// ---- CTA -----------------------------------------------------------------------------------------------
function CtaCard({ cta, check, params }: { cta: Cta[]; check: FlowMarket["cta_check"]; params: FlowMarket["cta_params"] }) {
  const [i, setI] = useState(0);
  const c = cta[Math.min(i, cta.length - 1)];
  const hist = useMemo(() => c ? ({
    animation: false,
    tooltip: { trigger: "axis" },
    legend: { top: 0, textStyle: { fontSize: 11 } },
    grid: { left: 44, right: 54, top: 30, bottom: 28 },
    xAxis: { type: "category", data: c.history.map((h) => h[0]), axisLabel: { fontSize: 10 } },
    yAxis: [{ type: "value", min: -c.max_exposure, max: c.max_exposure, axisLabel: { fontSize: 10 } },
            { type: "value", scale: true, splitLine: { show: false }, axisLabel: { fontSize: 10 } }],
    dataZoom: [{ type: "inside" }],
    series: [
      { name: "估算仓位", type: "line", showSymbol: false, data: c.history.map((h) => h[1]), color: "#2f5bea",
        areaStyle: { opacity: 0.12 }, lineStyle: { width: 1.4 },
        markLine: { silent: true, symbol: "none", label: { show: false }, lineStyle: { color: "#999", type: "dashed" }, data: [{ yAxis: 0 }] } },
      { name: c.label, type: "line", yAxisIndex: 1, showSymbol: false, data: c.history.map((h) => h[2]), color: "#9aa5b1", lineStyle: { width: 1 } },
    ],
  }) : {}, [c]);
  const scen = useMemo(() => c ? ({
    animation: false,
    tooltip: { trigger: "axis", valueFormatter: (v: number) => signed(v, 2) },
    grid: { left: 44, right: 12, top: 12, bottom: 28 },
    xAxis: { type: "category", data: c.scenarios.map((s) => `${s.move_pct > 0 ? "+" : ""}${s.move_pct}%`), axisLabel: { fontSize: 10 } },
    yAxis: { type: "value", axisLabel: { fontSize: 10 } },
    series: [{ name: "仓位变化", type: "bar", data: c.scenarios.map((s) => ({ value: s.change, itemStyle: { color: s.change >= 0 ? "#2e7d32" : "#c0392b" } })) }],
  }) : {}, [c]);
  if (!c) return null;
  const sell = c.nearest_sell_trigger, buy = c.nearest_buy_trigger;
  return (
    <section className="card">
      <div className="row">
        <h2>CTA 仓位估算 <span className="muted small">趋势跟踪模型 · 不是实际持仓</span></h2>
        <div className="seg wrap-seg">{cta.map((x, j) => <button key={x.symbol} className={j === i ? "on" : ""} onClick={() => setI(j)}>{x.label}</button>)}</div>
      </div>
      <div className="strip">
        <Stat k="估算仓位（−2 ~ +2）" v={`${signed(c.exposure, 2)}`} sub={`5 年分位 ${num(c.exposure_pct_rank_5y, 0)}`} />
        <Stat k="趋势强度（−1 ~ +1）" v={signed(c.trend, 2)} sub={`波动率 ${num(c.vol_ann_pct, 1)}% → 杠杆系数 ${num(c.scale, 2)}`} />
        <Stat k="5 日 / 20 日变化" v={`${signed(c.exposure_chg_5d, 2)} / ${signed(c.exposure_chg_20d, 2)}`} />
        <Stat k="最近的卖出触发" v={sell ? `${num(sell.flip_level, 0)}（${signed(sell.flip_pct, 1)}%）` : "—"} sub={sell ? `收盘跌破 → ${sell.label}信号转空` : "下方无翻转点"} />
        <Stat k="最近的买入触发" v={buy ? `${num(buy.flip_level, 0)}（${signed(buy.flip_pct, 1)}%）` : "—"} sub={buy ? `收盘涨破 → ${buy.label}信号转多` : "上方无翻转点"} />
      </div>
      <div className="grid2 flat">
        <div><h3 className="muted small">估算仓位 vs {c.label}（近 3 年）</h3><EChart option={hist} height={240} /></div>
        <div><h3 className="muted small">情景：明天收盘涨跌 x% 时，估算仓位变化（负 = 被迫卖出）</h3><EChart option={scen} height={240} /></div>
      </div>
      <div className="table-scroll"><table className="stocks">
        <thead><tr><th>周期</th><th>区间涨跌</th><th>信号</th><th>翻转价位</th><th>距现价</th><th className="hide-sm">满多价位</th><th className="hide-sm">满空价位</th></tr></thead>
        <tbody>{c.lookbacks.map((l) => (
          <tr key={l.days}><td>{l.label}</td><td className={(l.ret_pct ?? 0) >= 0 ? "up" : "down"}>{signed(l.ret_pct, 1)}%</td>
            <td><b className={(l.signal ?? 0) >= 0 ? "up" : "down"}>{signed(l.signal, 2)}</b></td>
            <td>{num(l.flip_level, 1)}</td><td>{signed(l.flip_pct, 1)}%</td>
            <td className="hide-sm">{num(l.full_long_level, 0)}</td><td className="hide-sm">{num(l.full_short_level, 0)}</td></tr>
        ))}</tbody>
      </table></div>
      <p className="muted small">
        CTA（商品交易顾问，多为趋势跟踪基金）不公布持仓。这里用业内常见的通用模型估算：
        {Object.values(params.lookbacks).join(" / ")} 四个周期的涨跌幅除以波动率，得到 −1 ~ +1 的信号再平均；
        再按目标波动率 {Math.round(params.target_vol * 100)}% 加杠杆（上限 {params.cap} 倍），所以波动率升高时即使趋势不变仓位也会降。
        翻转价位 = 明天收盘若越过该价，对应周期的信号就变号。真实 CTA 各家参数不同，只能当方向参考。
        {check?.LEV && check?.ASSET_MGR && <> 对照（近 5 年，标普期货）：模型仓位与 CFTC「资产管理人」净持仓相关 {signed(check.ASSET_MGR.corr_level, 2)}，
          与「杠杆基金」相关 {signed(check.LEV.corr_level, 2)}（4 周变化：{signed(check.ASSET_MGR.corr_change_4w, 2)} / {signed(check.LEV.corr_change_4w, 2)}）。
          CFTC 的杠杆基金以基差、相对价值交易为主，与趋势方向甚至相反，所以不能把它直接当成 CTA 持仓。</>}
      </p>
    </section>
  );
}

// ---- CFTC -----------------------------------------------------------------------------------------------
const GROUP_ORDER = ["ASSET_MGR", "LEV", "DEALER", "NONREPT"] as const;
const GROUP_SHORT: Record<string, string> = { ASSET_MGR: "资产管理人", LEV: "杠杆基金", DEALER: "交易商", NONREPT: "小户" };

function CftcCard({ blocks }: { blocks: CftcBlock[] }) {
  const [k, setK] = useState(blocks[0]?.key);
  const b = blocks.find((x) => x.key === k) ?? blocks[0];
  const option = useMemo(() => b ? ({
    animation: false,
    tooltip: { trigger: "axis", valueFormatter: (v: number) => (v == null ? "—" : v.toFixed(1) + "%") },
    legend: { top: 0, textStyle: { fontSize: 11 } },
    grid: { left: 44, right: 12, top: 30, bottom: 28 },
    xAxis: { type: "category", data: b.history.map((h) => h.date), axisLabel: { fontSize: 10 } },
    yAxis: { type: "value", axisLabel: { fontSize: 10, formatter: "{value}%" } },
    dataZoom: [{ type: "inside" }],
    series: (["ASSET_MGR", "LEV", "DEALER"] as const).map((g, j) => ({
      name: GROUP_SHORT[g], type: "line", showSymbol: false, data: b.history.map((h) => h[g] ?? null),
      color: ["#2f5bea", "#e67e22", "#9aa5b1"][j], lineStyle: { width: 1.4 } })),
  }) : {}, [b]);
  if (!b) return null;
  return (
    <section className="card">
      <div className="row">
        <h2>期货持仓（CFTC） <span className="muted small">按交易者类别 · 周二数据、周五公布</span></h2>
      </div>
      <div className="table-scroll"><table className="stocks">
        <thead><tr><th>合约</th><th>数据日</th>{GROUP_ORDER.map((g) => <th key={g}>{GROUP_SHORT[g]} 净持仓/OI</th>)}</tr></thead>
        <tbody>{blocks.map((x) => (
          <tr key={x.key} className={x.key === b.key ? "sel" : ""} onClick={() => setK(x.key)} style={{ cursor: "pointer" }}>
            <td><b>{x.label}</b></td><td className="small">{x.report_date.slice(5)}</td>
            {GROUP_ORDER.map((g) => {
              const v = x.groups[g];
              return <td key={g}>{v ? <><b className={(v.net_pct_oi ?? 0) >= 0 ? "up" : "down"}>{signed(v.net_pct_oi, 1)}%</b>
                <div className="muted small">周变 {signed(v.chg_1w != null && x.open_interest ? (100 * v.chg_1w) / x.open_interest : null, 1)}pt · 分位 {num(v.pct_rank_3y, 0)}</div></> : "—"}</td>;
            })}
          </tr>
        ))}</tbody>
      </table></div>
      <h3 className="muted small" style={{ marginTop: 12 }}>{b.label}：各类别净持仓 / 总持仓（近 3 年，点上表切换合约）</h3>
      <EChart option={option} height={240} />
      <p className="muted small">
        资产管理人 = 养老金、共同基金、保险等长期机构；杠杆基金 = 对冲基金、CTA、商品基金；交易商 = 银行做市（多为客户对手方）；
        小户 = 未达报告门槛的交易者。「分位」= 净持仓/OI 在近 3 年的百分位（100 = 最多头）。VIX 期货的净多 = 押注波动上升。
      </p>
    </section>
  );
}

// ---- venue mix ------------------------------------------------------------------------------------------
function VenueCard({ m }: { m: FlowMarket }) {
  const d = m.pool_daily;
  const last = m.pool_weekly[m.pool_weekly.length - 1];
  return (
    <section className="card">
      <h2>成交场所构成 <span className="muted small">股票池美股合计 · FINRA</span></h2>
      <div className="strip">
        <Stat k={`暗池 ATS（${last?.week.slice(5) ?? "—"} 周）`} v={last ? `${num(last.ats_pct, 1)}%` : "—"} />
        <Stat k="散户批发商" v={last ? `${num(last.wholesaler_pct, 1)}%` : "—"} />
        <Stat k="其他场外 / 交易所" v={last ? `${num(last.otc_other_pct, 1)}% / ${num(last.exchange_pct, 1)}%` : "—"} />
        <Stat k={`场外占比（${d?.date?.slice(5) ?? "—"}）`} v={d?.offex_pct != null ? `${num(d.offex_pct, 1)}%` : "—"} sub={d ? `1 年分位 ${num(d.offex_pct_rank_1y, 0)}` : undefined} />
        <Stat k="场外卖空占比" v={d?.short_pct != null ? `${num(d.short_pct, 1)}%` : "—"} sub={d ? `1 年分位 ${num(d.short_pct_rank_1y, 0)}` : undefined} />
      </div>
      <div className="grid2 flat">
        <div><h3 className="muted small">每周成交构成（晚 2–4 周公布）</h3><MixChart weeks={m.pool_weekly} /></div>
        {d?.series && <div><h3 className="muted small">每日场外占比 / 场外卖空占比（T+1）</h3><OffexChart d={d} /></div>}
      </div>
      <h3 className="muted small" style={{ marginTop: 12 }}>主要 ETF</h3>
      <div className="table-scroll"><table className="stocks">
        <thead><tr><th>ETF</th><th>暗池 ATS</th><th>散户批发商</th><th>场外占比（日）</th><th>场外卖空</th><th>CMF-20</th></tr></thead>
        <tbody>{Object.entries(m.etfs).map(([s, e]) => (
          <tr key={s}><td><a href={`#stock/${s}`}><b>{s}</b></a></td>
            <td>{num(e.weekly_summary?.ats_pct, 1)}% <span className="muted small">{signed(e.weekly_summary?.ats_pct_chg_vs_12w, 1)}</span></td>
            <td>{num(e.weekly_summary?.wholesaler_pct, 1)}% <span className="muted small">{signed(e.weekly_summary?.wholesaler_pct_chg_vs_12w, 1)}</span></td>
            <td>{num(e.daily?.offex_pct, 1)}%</td><td>{num(e.daily?.short_pct, 1)}%</td><td>{num(e.price_volume?.cmf20, 2)}</td></tr>
        ))}</tbody>
      </table></div>
      <p className="muted small">
        美股成交分三类场所：交易所（所有人）、暗池 ATS（机构大单撮合为主）、非 ATS 场外（主要是散户批发商内部成交，其余是银行/交易商）。
        散户批发商按名称识别：{m.wholesalers.map((w) => w.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())).join("、")}。
        小字为较 12 周均值的变化（百分点）。「场外卖空」多数是做市商卖给散户买家，不代表看空。
      </p>
    </section>
  );
}

// ---- leaderboard -----------------------------------------------------------------------------------------
type Col = [keyof FlowRow, string, (r: FlowRow) => string];
const COLS: Col[] = [
  ["ats_pct_chg_vs_12w", "暗池占比变化", (r) => `${signed(r.ats_pct_chg_vs_12w, 1)}pt`],
  ["ats_pct", "暗池占比", (r) => `${num(r.ats_pct, 1)}%`],
  ["wholesaler_pct_chg_vs_12w", "散户占比变化", (r) => `${signed(r.wholesaler_pct_chg_vs_12w, 1)}pt`],
  ["offex_pct_rank_1y", "场外占比分位", (r) => num(r.offex_pct_rank_1y, 0)],
  ["short_pct_rank_1y", "场外卖空分位", (r) => num(r.short_pct_rank_1y, 0)],
  ["cmf20", "CMF-20", (r) => num(r.cmf20, 2)],
  ["vol_ratio_20_50", "量比", (r) => num(r.vol_ratio_20_50, 2)],
  ["unusual_call_premium", "异常 Call 额", (r) => "$" + big(r.unusual_call_premium)],
  ["unusual_put_premium", "异常 Put 额", (r) => "$" + big(r.unusual_put_premium)],
  ["insider_net_90d", "内部人净额 90 天", (r) => (r.insider_net_90d! >= 0 ? "+$" : "−$") + big(Math.abs(r.insider_net_90d!)) + (r.insider_cluster_buy ? " ★" : "")],
  ["inst_holders_chg", "13F 机构数变化", (r) => signed(r.inst_holders_chg, 0)],
  ["inst_shares_chg_pct", "13F 持股变化", (r) => `${signed(r.inst_shares_chg_pct, 1)}%`],
  ["si_chg", "空头变化（上期）", (r) => `${signed(r.si_chg, 1)}%`],
  ["si_dtc", "回补天数", (r) => num(r.si_dtc, 1)],
  ["rally_pct", "上涨类型", (r) => `${RALLY_LABELS[r.rally_label ?? "none"]} ${signed(r.rally_pct, 0)}%`],
];

function Leaders({ rows }: { rows: FlowRow[] }) {
  const [sort, setSort] = useState<keyof FlowRow>("ats_pct_chg_vs_12w");
  const [asc, setAsc] = useState(false);
  const sorted = useMemo(() => [...rows].sort((a, b) => {
    const x = a[sort] as number | null, y = b[sort] as number | null;
    if (x == null) return 1;
    if (y == null) return -1;
    return asc ? x - y : y - x;
  }), [rows, sort, asc]);
  const week = rows.find((r) => r.mix_week)?.mix_week;
  return (
    <section className="card">
      <h2>个股资金线索 <span className="muted small">点表头排序 · 暗池/散户为 {week ?? "—"} 周</span></h2>
      <div className="table-scroll"><table className="stocks">
        <thead><tr><th>代码</th><th className="hide-sm">层</th>{COLS.map(([k, l]) => (
          <th key={k} className="click" onClick={() => { if (k === sort) setAsc(!asc); else { setSort(k); setAsc(false); } }}>
            {l}{k === sort ? (asc ? " ▲" : " ▼") : ""}</th>))}</tr></thead>
        <tbody>{sorted.map((r) => (
          <tr key={r.symbol}><td><a href={`#stock/${encodeURIComponent(r.symbol)}`}><b>{r.symbol}</b></a></td>
            <td className="hide-sm muted small">{LAYER_LABELS[r.layer ?? ""] ?? ""}</td>
            {COLS.map(([k, , f]) => <td key={k}>{r[k] == null ? "—" : f(r)}</td>)}</tr>
        ))}</tbody>
      </table></div>
      <p className="muted small">非美股（日/韩/台/港）没有 FINRA 和 Cboe 数据，只有 CMF 和量比。★ = 近 30 天集体买入。13F 列为最新季度 vs 上季度。上涨类型按距 20 日低点的涨幅排序，类型判断见个股页。CMF &gt; 0 表示收盘多靠近当日高点且放量，是量价代理，不是真实资金流。</p>
    </section>
  );
}
