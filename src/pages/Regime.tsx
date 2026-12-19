import { useMemo } from "react";
import { EChart } from "../components/EChart";
import { ErrorBox, Freshness } from "../components/Status";
import { useApi } from "../components/useApi";
import { num } from "../format";
import type { Regime as R, RegimePoint, View } from "../types";

const STATE: Record<string, [string, string]> = {
  risk_on: ["偏进攻", "on"], risk_off: ["偏防守", "off"], neutral: ["中性", "neutral"], missing: ["缺数据", "missing"],
};
const OVERALL: Record<string, string> = { risk_on: "适合承担风险", risk_off: "优先防守", mixed: "信号分歧，控制仓位" };

export function Regime() {
  const { data, error } = useApi<View<R>>("/api/regime/latest");
  const hist = useApi<RegimePoint[]>("/api/regime/history?days=1095");
  if (error) return <ErrorBox error={error} />;
  if (!data) return <div className="card muted">加载中…</div>;
  const r = data.data;
  return (
    <>
      <section className="card">
        <div className="muted small">Market Regime — 现在适合承担风险，还是该防守？</div>
        <div className={`overall ${r.overall}`}>{OVERALL[r.overall]}</div>
        <div className="muted">偏进攻 {r.risk_on} 项 · 偏防守 {r.risk_off} 项</div>
        <Freshness asOf={data.as_of} computedAt={data.computed_at} />
      </section>
      <section className="card">
        <table>
          <thead><tr><th>信号</th><th>当前值</th><th>状态</th><th className="hide-sm">规则</th></tr></thead>
          <tbody>{r.signals.map((s) => (
            <tr key={s.name}>
              <td>{s.name}<div className="muted small">{s.as_of ?? ""}</div></td>
              <td>{num(s.value, 2)}</td>
              <td><span className={`pill ${STATE[s.state][1]}`}>{STATE[s.state][0]}</span></td>
              <td className="muted small hide-sm">{s.rule}</td>
            </tr>
          ))}</tbody>
        </table>
        <p className="muted small">{r.note}</p>
      </section>
      {hist.data && hist.data.length > 0 && (
        <section className="card">
          <h2>历史 <span className="muted small">偏进攻项数 − 偏防守项数（近 3 年，每日按当天可得数据重算）</span></h2>
          <RegimeChart points={hist.data} />
        </section>
      )}
    </>
  );
}

function RegimeChart({ points }: { points: RegimePoint[] }) {
  const option = useMemo(() => ({
    animation: false,
    tooltip: { trigger: "axis", formatter: (ps: { dataIndex: number }[]) => {
      const p = points[ps[0].dataIndex];
      return `${p.as_of}<br/>${OVERALL[p.overall]}<br/>偏进攻 ${p.risk_on} · 偏防守 ${p.risk_off}`;
    } },
    grid: { left: 36, right: 16, top: 12, bottom: 50 },
    xAxis: { type: "category", data: points.map((p) => p.as_of) },
    yAxis: { type: "value", minInterval: 1 },
    dataZoom: [{ type: "inside" }, { type: "slider", height: 16, bottom: 6 }],
    series: [{ type: "bar", barCategoryGap: 0, data: points.map((p) => ({ value: p.risk_on - p.risk_off,
      itemStyle: { color: p.overall === "risk_on" ? "#2e7d32" : p.overall === "risk_off" ? "#c0392b" : "#c9a227" } })) }],
  }), [points]);
  return <EChart option={option} height={220} />;
}
