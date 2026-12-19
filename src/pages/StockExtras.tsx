import { useMemo } from "react";
import { EChart } from "../components/EChart";
import { num, signed } from "../format";
import type { Earnings, HeatRow, Options } from "../types";

export type Level = { y: number; label: string; color: string };
const CALL = "#e67e22", PUT = "#16a085", PAIN = "#7f8c8d";

export function optionLevels(o: Options | null): Level[] {
  if (!o || o.stale) return [];
  const out: Level[] = [];
  if (o.call_wall) out.push({ y: o.call_wall, label: `Call 墙 ${o.call_wall}`, color: CALL });
  if (o.put_wall) out.push({ y: o.put_wall, label: `Put 墙 ${o.put_wall}`, color: PUT });
  if (o.max_pain_monthly) out.push({ y: o.max_pain_monthly, label: `Max Pain ${o.max_pain_monthly}（${o.monthly_expiry?.slice(5)}）`, color: PAIN });
  return out;
}

function big(v: number | null | undefined): string {
  if (v === null || v === undefined) return "—";
  const a = Math.abs(v);
  if (a >= 1e9) return (v / 1e9).toFixed(2) + "B";
  if (a >= 1e6) return (v / 1e6).toFixed(1) + "M";
  if (a >= 1e3) return (v / 1e3).toFixed(1) + "K";
  return v.toFixed(0);
}

export function OptionsCard({ o }: { o: Options }) {
  const oiOption = useMemo(() => {
    const k = o.strikes.k.map(String);
    return {
      animation: false,
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
      legend: { top: 0, data: ["Call OI", "Put OI"] },
      grid: { left: 52, right: 16, top: 28, bottom: 40 },
      xAxis: { type: "category", data: k, axisLabel: { fontSize: 10 } },
      yAxis: { type: "value", axisLabel: { fontSize: 10, formatter: (v: number) => big(v) } },
      dataZoom: [{ type: "inside" }],
      series: [
        { name: "Call OI", type: "bar", data: o.strikes.call_oi, itemStyle: { color: CALL }, barGap: "0%",
          markLine: { silent: true, symbol: "none", label: { formatter: `现价 ${o.spot}`, fontSize: 10 }, lineStyle: { color: "#2f5bea" },
                      data: [{ xAxis: nearest(o.strikes.k, o.spot) }] } },
        { name: "Put OI", type: "bar", data: o.strikes.put_oi, itemStyle: { color: PUT } },
      ],
    };
  }, [o]);
  const gexOption = useMemo(() => ({
    animation: false,
    tooltip: { trigger: "axis", valueFormatter: (v: number) => "$" + big(v) },
    grid: { left: 52, right: 16, top: 12, bottom: 40 },
    xAxis: { type: "category", data: o.strikes.k.map(String), axisLabel: { fontSize: 10 } },
    yAxis: { type: "value", axisLabel: { fontSize: 10, formatter: (v: number) => big(v) } },
    dataZoom: [{ type: "inside" }],
    series: [{ name: "GEX", type: "bar", data: o.strikes.gex.map((v) => ({ value: v, itemStyle: { color: (v ?? 0) >= 0 ? "#2e7d32" : "#c0392b" } })),
               markLine: { silent: true, symbol: "none", label: { show: false }, lineStyle: { color: "#2f5bea" }, data: [{ xAxis: nearest(o.strikes.k, o.spot) }] } }],
  }), [o]);

  return (
    <section className="card">
      <div className="row"><h2>期权持仓 <span className="muted small">Cboe 延时数据 · {o.data_time.slice(0, 16)} · OI 为上一交易日</span></h2></div>
      {o.stale && <div className="warn small">⚠ Cboe 这只代码的数据停在 {o.data_time.slice(0, 10)}，没有随行情更新（Cboe 的问题，不是本站漏抓）。下面的墙位 / Max Pain 已过时，仅供参考，也不再画到 K 线上。</div>}
      <div className="strip opt-strip">
        <S k="上方 Call 墙" v={o.call_wall ? `${o.call_wall}（${signed(o.call_wall_pct, 1)}%）` : "—"} />
        <S k="下方 Put 墙" v={o.put_wall ? `${o.put_wall}（${signed(o.put_wall_pct, 1)}%）` : "—"} />
        <S k={`Max Pain 月度 ${o.monthly_expiry?.slice(5) ?? ""}`} v={num(o.max_pain_monthly, 1)} />
        <S k={`Max Pain 最近 ${o.front_expiry?.slice(5) ?? ""}`} v={num(o.max_pain_front, 1)} />
        <S k="IV30 · Put/Call(OI)" v={`${num(o.iv30, 1)}% · ${num(o.pcr_oi, 2)}`} />
        <S k="净 GEX（每 1%）" v={`$${big(o.gex_total)}`} />
      </div>
      <div className="grid2 flat">
        <div><h3 className="muted small">各行权价持仓（{o.front_days} 天内到期合计，±35% 行权价）</h3><EChart option={oiOption} height={260} /></div>
        <div><h3 className="muted small">Gamma 敞口 GEX（正 = 做市商倾向压波动，负 = 放大波动）</h3><EChart option={gexOption} height={260} /></div>
      </div>
      <h3 className="muted small">各到期日：Max Pain 与期权隐含波动（平值跨式价格 / 股价）</h3>
      <div className="table-scroll"><table className="stocks">
        <thead><tr><th>到期</th><th>天数</th><th>Max Pain</th><th>隐含波动 ±</th><th>平值 IV</th><th className="hide-sm">Call OI</th><th className="hide-sm">Put OI</th></tr></thead>
        <tbody>{o.expiries.map((e) => (
          <tr key={e.expiry}><td>{e.expiry}{e.monthly && <span className="pill neutral">月度</span>}</td><td>{e.days}</td>
            <td>{num(e.max_pain, 1)}</td><td>{e.move_pct != null ? `${num(e.move_pct, 1)}%` : "—"}</td><td>{e.atm_iv != null ? `${num(e.atm_iv, 1)}%` : "—"}</td>
            <td className="hide-sm">{big(e.call_oi)}</td><td className="hide-sm">{big(e.put_oi)}</td></tr>
        ))}</tbody>
      </table></div>
      <p className="muted small">
        Call/Put 墙 = 现价上方/下方持仓最大的行权价；Max Pain = 让期权买方到期总价值最小的价格。
        GEX 假设做市商持有多头 Call、空头 Put（业内常用的简化），是估算不是实测头寸。快照每天归档一次，历史从 2026-12-19 起积累。
      </p>
    </section>
  );
}

function nearest(ks: number[], x: number): string {
  if (!ks.length) return "";
  return String(ks.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a)));
}

function S({ k, v }: { k: string; v: string }) {
  return <div className="stat"><div className="muted small">{k}</div><div className="v">{v}</div></div>;
}

const TIMING: Record<string, string> = { before_open: "盘前", after_close: "盘后", during: "盘中", unknown: "时间未知" };

export function EarningsCard({ e }: { e: Earnings | null }) {
  if (!e) return <section className="card"><h2>财报</h2><div className="muted small">暂无财报数据（ETF / 指数没有财报）。</div></section>;
  const n = e.next;
  return (
    <section className="card">
      <h2>财报</h2>
      {n ? (
        <div className="earn-next">
          下次财报 <b>{n.date}</b> {TIMING[n.timing]} · <b>{n.days_until}</b> 天后
          {n.eps_est != null && <> · 预期 EPS {num(n.eps_est, 2)}</>}
          <div className="small">
            期权隐含波动 <b>{n.implied_move_pct != null ? `±${num(n.implied_move_pct, 1)}%` : "—"}</b>
            {n.implied_expiry && <span className="muted">（{n.implied_expiry} 到期）</span>}
            {" "}vs 历史平均 <b>±{num(e.avg_abs_move_pct, 1)}%</b>（近 {e.n} 次）
          </div>
        </div>
      ) : <div className="muted small">下次财报日期未知。</div>}
      <div className="small muted">近 {e.n} 次：上涨 {e.up_ratio != null ? Math.round(e.up_ratio * 100) : "—"}% · 超预期 {e.beat_ratio != null ? Math.round(e.beat_ratio * 100) : "—"}% · 中位波动 ±{num(e.median_abs_move_pct, 1)}%</div>
      <div className="table-scroll"><table className="stocks">
        <thead><tr><th>日期</th><th>EPS 实际/预期</th><th>超预期</th><th>跳空</th><th>当日</th><th className="hide-sm">5 日</th></tr></thead>
        <tbody>{e.history.map((h) => (
          <tr key={h.time}><td>{h.date}<div className="muted small">{TIMING[h.timing]}</div></td>
            <td>{num(h.eps, 2)} / {num(h.eps_est, 2)}</td>
            <td className={(h.surprise_pct ?? 0) >= 0 ? "up" : "down"}>{signed(h.surprise_pct, 1)}%</td>
            <td className={(h.gap_pct ?? 0) >= 0 ? "up" : "down"}>{signed(h.gap_pct, 1)}%</td>
            <td className={(h.move_pct ?? 0) >= 0 ? "up" : "down"}><b>{signed(h.move_pct, 1)}%</b></td>
            <td className={`hide-sm ${(h.move_5d_pct ?? 0) >= 0 ? "up" : "down"}`}>{signed(h.move_5d_pct, 1)}%</td></tr>
        ))}</tbody>
      </table></div>
      <p className="muted small">反应日 = 公布后第一个收盘的交易日（盘后公布算下一交易日）。跳空 = 反应日开盘 / 前收；当日 = 反应日收盘 / 前收。</p>
    </section>
  );
}

export function AttentionCard({ heat, wiki }: { heat: HeatRow | null; wiki: [string, number][] }) {
  const option = useMemo(() => ({
    animation: false,
    tooltip: { trigger: "axis" },
    grid: { left: 48, right: 12, top: 10, bottom: 24 },
    xAxis: { type: "time", axisLabel: { fontSize: 10 } },
    yAxis: { type: "value", axisLabel: { fontSize: 10, formatter: (v: number) => big(v) } },
    series: [{ name: "维基浏览量", type: "line", data: wiki, showSymbol: false, lineStyle: { width: 1.2 } }],
  }), [wiki]);
  return (
    <section className="card">
      <h2>散户热度</h2>
      <table className="kv"><tbody>
        <tr><td className="muted">Reddit 排名（ApeWisdom）</td><td>{heat?.reddit_rank ? `#${heat.reddit_rank}（前一天 #${heat.reddit_rank_24h_ago ?? "—"}）` : "未上榜"}</td></tr>
        <tr><td className="muted">24 小时提及</td><td>{heat?.reddit_mentions ?? "—"} {heat?.reddit_mentions_change_pct != null && <span className={heat.reddit_mentions_change_pct >= 0 ? "up" : "down"}>（{signed(heat.reddit_mentions_change_pct, 0)}%）</span>}</td></tr>
        <tr><td className="muted">维基日均浏览（近 7 日均值 / 前 90 日中位数）</td><td>{big(heat?.wiki_views_7d_avg)} / {big(heat?.wiki_views_90d_median)} {heat?.wiki_attention_ratio != null && <b>（{num(heat.wiki_attention_ratio, 2)}×）</b>}</td></tr>
      </tbody></table>
      {wiki.length > 0 && <EChart option={option} height={150} />}
      <p className="muted small">Reddit 只覆盖美股代码；维基为英文版人工浏览量（不含爬虫）。关注度大幅上升常伴随大事件或情绪过热。</p>
    </section>
  );
}
