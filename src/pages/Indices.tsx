import { useMemo } from "react";
import { EChart } from "../components/EChart";
import { ErrorBox, Freshness } from "../components/Status";
import { useApi } from "../components/useApi";
import { num, signed } from "../format";
import type { IndexItem, Indices as I } from "../types";

const NAMES: Record<string, string> = {
  "^GSPC": "标普 500", "^NDX": "纳斯达克 100", "^DJI": "道琼斯", "^RUT": "罗素 2000", "^IXIC": "纳斯达克综指",
  SPY: "标普 500 ETF", QQQ: "纳指 100 ETF", DIA: "道指 ETF", IWM: "罗素 2000 ETF",
  "^SOX": "费城半导体", SOXX: "半导体 ETF (iShares)", SMH: "半导体 ETF (VanEck)", XLK: "科技板块 ETF", IGV: "软件 ETF",
  TQQQ: "3× 纳指 100", SOXL: "3× 半导体", SQQQ: "−3× 纳指 100", SOXS: "−3× 半导体",
  "^N225": "日经 225", "^KS11": "韩国综指", "^TWII": "台湾加权", "^HSI": "恒生指数", "000001.SS": "上证综指",
  SGOV: "0–3 月美债 ETF", BIL: "1–3 月美债 ETF",
};

export function Indices() {
  const { data, error } = useApi<I>("/api/indices");
  if (error) return <ErrorBox error={error} />;
  if (!data) return <div className="card muted">加载中…</div>;
  const asOf = data.groups.flatMap((g) => g.items.map((i) => i.date)).sort().at(-1) ?? "";
  return (
    <>
      <section className="card row">
        <div><h2 style={{ margin: 0 }}>指数与 ETF</h2><div className="muted small">点卡片看 K 线、支撑阻力、期权墙（美股 ETF）</div></div>
        <Freshness asOf={asOf} />
      </section>
      {data.groups.map((g) => (
        <section key={g.key} className="card">
          <h2>{g.label}</h2>
          <div className="idx-grid">{g.items.map((it) => <Card key={it.symbol} it={it} />)}</div>
        </section>
      ))}
      <p className="muted small">涨跌均为本币；亚洲指数为当地收盘。趋势标签：价格在 MA50 和 MA200 之上 = 多头，都在之下 = 空头，其余 = 震荡。</p>
    </>
  );
}

function trend(it: IndexItem): [string, string] {
  const a = it.vs_ma50_pct, b = it.vs_ma200_pct;
  if (a === null || b === null) return ["—", "missing"];
  if (a > 0 && b > 0) return ["多头", "on"];
  if (a < 0 && b < 0) return ["空头", "off"];
  return ["震荡", "neutral"];
}

function Card({ it }: { it: IndexItem }) {
  const [t, cls] = trend(it);
  const up = (it.change_pct ?? 0) >= 0;
  const option = useMemo(() => {
    const first = it.spark[0], last = it.spark.at(-1) ?? 0;
    const c = last >= first ? "#2e7d32" : "#c0392b";
    return { animation: false, grid: { left: 0, right: 0, top: 4, bottom: 0 },
      xAxis: { type: "category", show: false, data: it.spark.map((_, i) => i) }, yAxis: { type: "value", show: false, scale: true },
      series: [{ type: "line", data: it.spark, showSymbol: false, lineStyle: { width: 1.3, color: c },
                 areaStyle: { color: c, opacity: 0.08 } }] };
  }, [it.spark]);
  return (
    <a className="idx-card" href={`#stock/${encodeURIComponent(it.symbol)}`}>
      <div className="row"><b>{NAMES[it.symbol] ?? it.symbol}</b><span className={`pill ${cls}`}>{t}</span></div>
      <div className="muted small">{it.symbol}</div>
      <div className="idx-px"><span>{num(it.close, it.close !== null && it.close > 1000 ? 0 : 2)}</span>
        <span className={up ? "up" : "down"}>{signed(it.change_pct, 2)}%</span></div>
      <EChart option={option} height={48} />
      <div className="idx-stats small">
        <span>5日 <b className={(it.ret_5d ?? 0) >= 0 ? "up" : "down"}>{signed(it.ret_5d, 1)}%</b></span>
        <span>20日 <b className={(it.ret_20d ?? 0) >= 0 ? "up" : "down"}>{signed(it.ret_20d, 1)}%</b></span>
        <span>今年 <b className={(it.ret_ytd ?? 0) >= 0 ? "up" : "down"}>{signed(it.ret_ytd, 1)}%</b></span>
        <span>RSI <b>{num(it.rsi14, 0)}</b></span>
        <span>距MA200 <b>{signed(it.vs_ma200_pct, 1)}%</b></span>
        <span>距52周高 <b>{signed(it.from_52w_high_pct, 1)}%</b></span>
      </div>
    </a>
  );
}
