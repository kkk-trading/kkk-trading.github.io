export interface View<T> { as_of: string; computed_at: string; data: T }

export interface Dimension { weight: number; score: number | null; inputs: string[] }
export interface Sentiment {
  score: number; label: string; stance: string;
  dimensions: Record<string, Dimension>;
  change: { d1: number | null; d5: number | null; d20: number | null };
  dims_used: string[]; method: string;
}
export interface SentimentPoint { as_of: string; score: number; label: string; dims: Record<string, number | null> }

export interface RegimeSignal { name: string; value: number | null; state: "risk_on" | "risk_off" | "neutral" | "missing"; rule: string; as_of: string | null }
export interface Regime { overall: "risk_on" | "risk_off" | "mixed"; risk_on: number; risk_off: number; signals: RegimeSignal[]; note: string }

export interface Layer { key: string; label: string; symbols: string[]; pct_above_ma50: number | null; ret_20d: number | null }

export type MarketPoint = { as_of: string } & Record<string, number | null>;

export interface StockRow {
  symbol: string; layer: string | null; date: string; close: number | null; change_pct: number | null;
  ret_5d: number | null; ret_20d: number | null; ret_63d: number | null; ret_ytd: number | null;
  rsi14: number | null; vs_ma20_pct: number | null; vs_ma50_pct: number | null; vs_ma200_pct: number | null;
  rs_vs_qqq_63d: number | null; rs_vs_layer_63d: number | null; atr_pct: number | null; vol_ratio_50d: number | null;
  from_52w_high_pct: number | null; next_resistance_pct: number | null; next_support_pct: number | null;
}

export interface Zone { kind: "resistance" | "support"; low: number; high: number; touches: number; last_touch: string; distance_pct: number }

export type Bar = [string, number, number, number, number, number | null]; // t, o, h, l, c, v

export interface Chart {
  interval: "1d" | "4h" | "1h"; tz: string; bars: Bar[]; zones: Zone[]; atr14: number | null; last_bar: string | null;
  overlays: Record<"ma20" | "ma50" | "ma200" | "rsi14" | "macd" | "signal" | "hist", (number | null)[]>;
}

export interface StockSetup extends StockRow {
  ma20: number | null; ma50: number | null; ma200: number | null; atr14: number | null;
  macd: { macd: number | null; signal: number | null; hist: number | null };
  high_52w: number | null; low_52w: number | null; zones: Zone[];
}
export type StockDetail = View<StockSetup> & { chart: Chart };

export interface MacroSeries { label: string; source: string; last: string; symbol?: string; points: [string, number][] }
export type Macro = Record<string, MacroSeries>;
