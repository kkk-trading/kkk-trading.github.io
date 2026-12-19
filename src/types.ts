export interface View<T> { as_of: string; computed_at: string; data: T }

export interface Dimension { weight: number; score: number | null; inputs: string[]; detail?: InputDetail[] }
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
export type StockDetail = View<StockSetup> & { chart: Chart; options: Options | null; earnings: Earnings | null;
  heat: HeatRow | null; wiki_views: [string, number][] };

export interface MacroSeries { label: string; source: string; last: string; symbol?: string; points: [string, number][] }
export type Macro = Record<string, MacroSeries>;

// ---- M3b ----
export interface InputDetail { key: string; label: string; fear_inverted: boolean; value: number | null; pct: number | null }
export interface SentimentAt {
  as_of: string; sentiment: Sentiment; market: Record<string, number | null>; layers: Layer[];
  regime: Regime | null; prev: { d1: string | null; d5: string | null }; next: string | null;
  range: { first: string; last: string }; explain: string[];
}
export interface RegimePoint { as_of: string; overall: "risk_on" | "risk_off" | "mixed"; risk_on: number; risk_off: number }

export interface IndexItem extends StockRow { ma50: number | null; ma200: number | null; high_52w: number | null; low_52w: number | null; spark: number[] }
export interface Indices { groups: { key: string; label: string; items: IndexItem[] }[] }

export interface Expiry { expiry: string; days: number; monthly: boolean; max_pain: number | null; call_oi: number; put_oi: number;
  strike?: number; straddle?: number; move_pct?: number; atm_iv?: number }
export interface Options {
  as_of: string; spot: number; data_time: string; iv30: number | null;
  call_wall: number | null; put_wall: number | null; call_wall_pct: number | null; put_wall_pct: number | null;
  top_calls: { strike: number; oi: number }[]; top_puts: { strike: number; oi: number }[];
  max_pain_front: number | null; front_expiry: string | null; max_pain_monthly: number | null; monthly_expiry: string | null;
  pcr_oi: number | null; pcr_vol: number | null; total_oi: number; total_vol: number; gex_total: number | null;
  expiries: Expiry[]; front_days: number;
  strikes: { k: number[]; call_oi: number[]; put_oi: number[]; call_vol: number[]; put_vol: number[]; gex: (number | null)[] };
}
export type Timing = "before_open" | "after_close" | "during" | "unknown";
export interface EarningsRow { time: string; date: string; timing: Timing; eps_est: number | null; eps: number | null; surprise_pct: number | null;
  reaction_date?: string; gap_pct?: number | null; move_pct?: number | null; move_5d_pct?: number | null }
export interface Earnings {
  as_of: string; symbol: string; history: EarningsRow[]; avg_abs_move_pct: number | null; median_abs_move_pct: number | null;
  up_ratio: number | null; beat_ratio: number | null; n: number;
  next: (EarningsRow & { days_until: number; implied_move_pct: number | null; implied_expiry: string | null }) | null;
}
export interface HeatRow { symbol: string; layer?: string | null;
  reddit_rank?: number; reddit_rank_24h_ago?: number; reddit_mentions?: number; reddit_mentions_24h_ago?: number;
  reddit_mentions_change_pct?: number | null; reddit_upvotes?: number;
  wiki_views_7d_avg?: number; wiki_views_90d_median?: number; wiki_attention_ratio?: number | null; wiki_last?: string }
export interface Heat { rows: HeatRow[]; reddit_as_of: string | null; pool_reddit_history: { as_of: string; mentions: number; n: number }[] }
export interface CalEvent { date: string; time: string | null; title: string; kind: string; importance: number; detail?: string;
  symbol?: string; timing?: Timing; implied_move_pct?: number | null }
export interface Calendar { events: CalEvent[]; macro_as_of: string | null }
