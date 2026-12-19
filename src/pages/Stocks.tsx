import { useMemo, useState } from "react";
import { ErrorBox, Freshness } from "../components/Status";
import { useApi } from "../components/useApi";
import { num, signed } from "../format";
import type { StockRow } from "../types";

type Meta = { layers: Record<string, { label: string; symbols: string[] }> };
type Key = keyof StockRow;

const HEAT = [["change_pct", "当日"], ["ret_5d", "5 日"], ["ret_20d", "20 日"], ["ret_63d", "63 日"], ["ret_ytd", "今年"]] as const;

// [key, header, digits, suffix, hide on small screens, tooltip]
const COLS: [Key, string, number, string, boolean, string][] = [
  ["close", "收盘", 2, "", false, "最新收盘价（本币，已复权）"],
  ["change_pct", "当日", 1, "%", false, "当日涨跌幅"],
  ["ret_5d", "5日", 1, "%", true, "近 5 个交易日涨跌"],
  ["ret_20d", "20日", 1, "%", false, "近 20 个交易日涨跌"],
  ["ret_63d", "63日", 1, "%", true, "近 63 个交易日（约一季度）涨跌"],
  ["ret_ytd", "今年", 1, "%", true, "年初至今"],
  ["rsi14", "RSI", 0, "", false, "RSI(14)，>70 超买，<30 超卖"],
  ["vs_ma50_pct", "距MA50", 1, "%", true, "收盘价相对 50 日均线"],
  ["vs_ma200_pct", "距MA200", 1, "%", false, "收盘价相对 200 日均线"],
  ["rs_vs_qqq_63d", "强于QQQ", 1, "", true, "63 日涨幅减去 QQQ 63 日涨幅（百分点）"],
  ["rs_vs_layer_63d", "强于同层", 1, "", true, "63 日涨幅减去同层等权平均（百分点）"],
  ["vol_ratio_50d", "量比", 2, "", true, "当日成交量 / 前 50 日均量"],
  ["from_52w_high_pct", "距52周高", 1, "%", true, "相对 52 周最高价"],
  ["next_resistance_pct", "上方阻力", 1, "%", true, "最近阻力区中点距现价"],
  ["next_support_pct", "下方支撑", 1, "%", true, "最近支撑区中点距现价"],
];
const SIGNED = new Set<Key>(["change_pct", "ret_5d", "ret_20d", "ret_63d", "ret_ytd", "vs_ma50_pct", "vs_ma200_pct",
  "rs_vs_qqq_63d", "rs_vs_layer_63d", "from_52w_high_pct", "next_resistance_pct", "next_support_pct"]);

// diverging fill for a % move; saturates at ±sat
export function heatColor(v: number | null, sat: number): string {
  if (v === null || v === undefined) return "var(--line)";
  const a = Math.min(Math.abs(v) / sat, 1) * 0.85 + 0.08;
  return v >= 0 ? `rgba(46,125,50,${a.toFixed(2)})` : `rgba(192,57,43,${a.toFixed(2)})`;
}
const SAT: Record<string, number> = { change_pct: 4, ret_5d: 8, ret_20d: 15, ret_63d: 30, ret_ytd: 50 };

export function Stocks() {
  const rows = useApi<StockRow[]>("/api/stocks");
  const meta = useApi<Meta>("/api/meta");
  const [heat, setHeat] = useState<(typeof HEAT)[number][0]>("change_pct");
  const [layer, setLayer] = useState<string>("all");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<{ k: Key; desc: boolean }>({ k: "change_pct", desc: true });

  const layers = meta.data?.layers ?? {};
  const members = useMemo(() => (rows.data ?? []).filter((r) => r.layer), [rows.data]);
  const bench = useMemo(() => (rows.data ?? []).filter((r) => !r.layer), [rows.data]);

  const shown = useMemo(() => {
    const qq = q.trim().toUpperCase();
    const list = members.filter((r) => (layer === "all" || r.layer === layer) && (!qq || r.symbol.includes(qq)));
    const v = (r: StockRow) => (r[sort.k] as number | null) ?? (sort.desc ? -Infinity : Infinity);
    return [...list].sort((a, b) => (sort.desc ? v(b) - v(a) : v(a) - v(b)));
  }, [members, layer, q, sort]);

  if (rows.error) return <ErrorBox error={rows.error} />;
  if (!rows.data) return <div className="card muted">加载中…</div>;
  const asOf = members.map((r) => r.date).sort().at(-1) ?? "";

  return (
    <>
      <section className="card">
        <div className="row">
          <h2>热力图 <span className="muted small">按产业链分层，颜色 = 涨跌幅，点击进入个股</span></h2>
          <div className="seg">{HEAT.map(([k, l]) => <button key={k} className={heat === k ? "on" : ""} onClick={() => setHeat(k)}>{l}</button>)}</div>
        </div>
        {Object.entries(layers).map(([lk, lv]) => {
          const tiles = members.filter((r) => r.layer === lk);
          const avg = tiles.reduce((s, r) => s + ((r[heat] as number) ?? 0), 0) / Math.max(tiles.length, 1);
          return (
            <div key={lk} className="heat-layer">
              <div className="heat-title">{lv.label} <span className={avg >= 0 ? "up" : "down"}>{signed(avg, 1)}%</span> <span className="muted small">等权</span></div>
              <div className="heat">
                {tiles.map((r) => (
                  <a key={r.symbol} href={`#stock/${encodeURIComponent(r.symbol)}`} className="tile"
                     style={{ background: heatColor(r[heat] as number | null, SAT[heat]) }} title={`${r.symbol} ${signed(r[heat] as number | null, 2)}%`}>
                    <b>{r.symbol}</b><span>{signed(r[heat] as number | null, 1)}%</span>
                  </a>
                ))}
              </div>
            </div>
          );
        })}
        <Freshness asOf={asOf} />
      </section>

      <section className="card">
        <div className="row">
          <div className="seg wrap-seg">
            <button className={layer === "all" ? "on" : ""} onClick={() => setLayer("all")}>全部 {members.length}</button>
            {Object.entries(layers).map(([k, v]) => <button key={k} className={layer === k ? "on" : ""} onClick={() => setLayer(k)}>{v.label.split(" ")[0]}</button>)}
          </div>
          <input className="search" placeholder="搜索代码" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="table-scroll">
          <table className="stocks">
            <thead><tr>
              <th>代码</th>
              {COLS.map(([k, h, , , hide, tip]) => (
                <th key={k} title={tip} className={`sortable ${hide ? "hide-sm" : ""}`}
                    onClick={() => setSort((s) => ({ k, desc: s.k === k ? !s.desc : true }))}>
                  {h}{sort.k === k ? (sort.desc ? " ↓" : " ↑") : ""}
                </th>
              ))}
            </tr></thead>
            <tbody>{shown.map((r) => <Row key={r.symbol} r={r} layerLabel={layers[r.layer ?? ""]?.label} />)}</tbody>
          </table>
        </div>
        <p className="muted small">点表头排序，鼠标停在表头上看说明。非美股价格为本币；所有数据为日线收盘口径。</p>
      </section>

      {bench.length > 0 && (
        <section className="card">
          <h2>基准与杠杆 ETF</h2>
          <div className="table-scroll"><table className="stocks"><tbody>{bench.map((r) => <Row key={r.symbol} r={r} />)}</tbody></table></div>
        </section>
      )}
    </>
  );
}

function Row({ r, layerLabel }: { r: StockRow; layerLabel?: string }) {
  return (
    <tr className="click" onClick={() => { window.location.hash = `stock/${encodeURIComponent(r.symbol)}`; }}>
      <td><b>{r.symbol}</b>{layerLabel && <div className="muted small">{layerLabel.split(" ")[0]}</div>}</td>
      {COLS.map(([k, , d, suf, hide]) => {
        const v = r[k] as number | null;
        const cls = SIGNED.has(k) && v !== null ? (v >= 0 ? "up" : "down")
          : k === "rsi14" && v !== null ? (v >= 70 ? "down" : v <= 30 ? "up" : "") : "";
        return <td key={k} className={`${cls} ${hide ? "hide-sm" : ""}`}>{SIGNED.has(k) ? signed(v, d) : num(v, d)}{v !== null ? suf : ""}</td>;
      })}
    </tr>
  );
}
