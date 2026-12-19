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
  heat: HeatRow | null; wiki_views: [string, number][]; flow: StockFlow | null; insider: Insider | null; inst: Inst | null;
  smart: Smart | null };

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
  stale?: boolean;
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

// ---- M4 money flow ----
export interface Unusual { symbol?: string; as_of?: string; spot?: number; expiry: string; days: number; cp: "C" | "P"; strike: number;
  vol: number; oi: number; vol_oi: number | null; price: number | null; premium: number | null; iv: number | null; delta: number | null;
  moneyness_pct: number | null }
export interface DailyOffex { date: string; offex_pct: number | null; offex_pct_20d: number | null; offex_pct_rank_1y: number | null;
  short_pct: number | null; short_pct_20d: number | null; short_pct_rank_1y: number | null; series?: [string, number | null, number | null][] }
export interface MixWeek { week: string; sessions: number; volume: number; ats_pct: number | null; wholesaler_pct: number | null;
  otc_other_pct: number | null; exchange_pct: number | null; offex_pct: number | null }
export interface MixSummary { week?: string; ats_pct?: number | null; wholesaler_pct?: number | null; otc_other_pct?: number | null;
  exchange_pct?: number | null; ats_pct_avg12w?: number | null; ats_pct_chg_vs_12w?: number | null; wholesaler_pct_avg12w?: number | null;
  wholesaler_pct_chg_vs_12w?: number | null }
export interface PriceVolume { cmf20?: number | null; cmf20_5d_ago?: number | null; cmf20_rank_1y?: number | null;
  up_volume_share_20d?: number | null; vol_ratio_20_50?: number | null }
export interface FlowOptions { as_of: string; unusual: Unusual[]; unusual_count: number; unusual_call_premium: number | null;
  unusual_put_premium: number | null; call_premium: number | null; put_premium: number | null; call_premium_share: number | null;
  pcr_vol: number | null; spot: number | null }
export interface StockFlow { as_of: string; symbol: string; price_volume: PriceVolume; daily?: DailyOffex | Record<string, never>;
  weekly?: MixWeek[]; weekly_summary?: MixSummary; options?: FlowOptions }
export interface CftcGroup { label: string; net: number | null; net_pct_oi: number | null; chg_1w: number | null; chg_4w: number | null; pct_rank_3y: number | null }
export interface CftcBlock { key: string; label: string; report_date: string; published: string; open_interest: number | null;
  groups: Record<string, CftcGroup>; history: { date: string; ASSET_MGR?: number; LEV?: number; DEALER?: number }[] }
export interface CtaLookback { days: number; label: string; signal: number | null; ret_pct: number | null; flip_level: number | null;
  flip_pct: number | null; full_long_level: number | null; full_short_level: number | null }
export interface Cta { symbol: string; label: string; as_of: string; close: number; trend: number; exposure: number; scale: number;
  vol_ann_pct: number; max_exposure: number; exposure_pct_rank_5y: number | null; exposure_chg_5d: number | null; exposure_chg_20d: number | null;
  lookbacks: CtaLookback[]; scenarios: { move_pct: number; price: number; exposure: number; change: number }[];
  nearest_sell_trigger: CtaLookback | null; nearest_buy_trigger: CtaLookback | null; history: [string, number, number][] }
export interface FlowRow { symbol: string; layer: string | null; offex_pct: number | null; offex_pct_20d: number | null; offex_pct_rank_1y: number | null;
  short_pct: number | null; short_pct_rank_1y: number | null; ats_pct: number | null; ats_pct_chg_vs_12w: number | null;
  wholesaler_pct: number | null; wholesaler_pct_chg_vs_12w: number | null; mix_week: string | null; cmf20: number | null;
  up_volume_share_20d: number | null; vol_ratio_20_50: number | null; unusual_count: number | null; unusual_call_premium: number | null;
  unusual_put_premium: number | null; call_premium_share: number | null; insider_buy_90d?: number | null;
  insider_sell_disc_90d?: number | null; insider_net_90d?: number | null; insider_cluster_buy?: boolean | null;
  inst_holders_chg?: number | null; inst_shares_chg_pct?: number | null; inst_period?: string | null;
  si_chg?: number | null; si_dtc?: number | null; si_pct?: number | null; si_date?: string | null;
  rally_label?: RallyLabel | null; rally_pct?: number | null }
export interface FlowMarket { smart?: SmartMarket | null; options_stale: string[]; insider_buys?: InsiderTxSym[]; insider_sells?: InsiderTxSym[]; cftc: CftcBlock[]; cta: Cta[]; cta_check: Record<string, { corr_level: number | null; corr_change_4w: number | null }> | null;
  pool_daily: DailyOffex; pool_weekly: MixWeek[]; rows: FlowRow[]; unusual: Unusual[];
  etfs: Record<string, { daily: DailyOffex | null; weekly_summary: MixSummary | null; price_volume: PriceVolume | null }>;
  cta_params: { lookbacks: Record<string, string>; vol_window: number; target_vol: number; cap: number }; wholesalers: string[] }

// ---- M4.5 intraday ----
export interface LiveDim { weight: number; score: number | null; live: boolean; held_reason: string | null }
export interface LiveQuote { symbol: string; price: number | null; prev_close: number | null; change_pct: number | null;
  high: number | null; low: number | null; time: string }
export interface LiveCta { symbol: string; label: string; price: number; change_pct: number | null; exposure_prev: number;
  exposure_if_close_now: number; exposure_change: number; max_exposure: number; lookbacks: CtaLookback[];
  nearest_sell_trigger: CtaLookback | null; nearest_buy_trigger: CtaLookback | null }
export interface WallRow { symbol: string; price: number; change_pct: number | null; options_as_of: string;
  call_wall: number | null; call_wall_dist_pct: number | null; put_wall: number | null; put_wall_dist_pct: number | null;
  max_pain_monthly: number | null; max_pain_monthly_dist_pct: number | null; monthly_expiry: string | null; crossed?: boolean }
export interface LiveData { status: string; day: string; time: string; mode: string; volume_frac: number | null;
  sentiment: { score: number; label: string; stance: string; dimensions: Record<string, LiveDim> };
  prev_official: { as_of: string; score: number; label: string } | null;
  regime: { overall: "risk_on" | "risk_off" | "mixed"; risk_on: number; risk_off: number };
  strip: LiveQuote[]; vix: { value: number | null; prev: number | null };
  breadth: { n: number; up: number; down: number; avg_change_pct: number | null; pct_above_ma50: number | null; pct_above_ma200: number | null };
  gainers: LiveQuote[]; losers: LiveQuote[]; cta: LiveCta[]; walls: { etfs: WallRow[]; near: WallRow[]; near_pct: number } }
export interface Live { day: string; as_of: string; computed_at: string; data: LiveData; ticks: { time: string; score: number; regime: string }[];
  official_as_of: string | null; final: boolean }

// ---- M4.6 SEC ----
export interface InsiderTx { date: string; filed: string | null; owner: string | null; roles: string[]; code: string; label: string;
  ad: string | null; shares: number | null; price: number | null; value: number | null; plan_10b5_1: boolean;
  owned_after: number | null; direct: string | null; accession: string | null; n_owners?: number; amendment?: boolean }
export type InsiderTxSym = InsiderTx & { symbol: string };
export interface InsiderWindow { buy_count: number; buy_insiders: number; buy_value: number | null; sell_count: number;
  sell_insiders: number; sell_value: number | null; sell_value_planned: number | null; sell_value_discretionary: number | null;
  net_value: number | null }
export interface Insider { as_of: string; windows: Record<"30" | "90" | "365", InsiderWindow>; cluster_buy_30d: boolean;
  last_buy: InsiderTx | null; monthly: { month: string; buy: number | null; sell: number | null }[]; recent: InsiderTx[];
  n_transactions: number }
export interface InstHolder { name: string; shares: number | null; value_now: number | null; pct_of_13f: number | null;
  chg_shares: number | null; chg_pct: number | null; new: boolean; not_comparable?: boolean }
export interface InstMover { name: string; chg_shares: number | null; chg_value_now: number | null; status: "new" | "closed" | "changed" }
export interface Inst { as_of: string; symbol: string; period: string; prev_period: string | null; dataset: string; cusip: string;
  issuer: string; holders: number; holders_prev: number | null; holders_chg: number | null; shares: number | null;
  shares_prev: number | null; shares_chg_pct: number | null; new_positions: number | null; closed_positions: number | null;
  increased: number | null; decreased: number | null; comparable_holders: number | null; not_comparable: number | null;
  top_holders: InstHolder[]; top_buyers: InstMover[]; top_sellers: InstMover[] }

// ---- M4.7 smart money ----
export type RallyLabel = "accumulation" | "covering" | "retail" | "mixed" | "none";
export interface Signal { key: string; label: string; ok: boolean | null; value: number | string | null; as_of: string | null }
export interface Rally { as_of: string; rally_pct: number | null; days_from_low: number; in_rally: boolean; label: RallyLabel;
  scores: Record<"accumulation" | "covering" | "retail", { score: number | null; available: number }>;
  signals: Record<"accumulation" | "covering" | "retail", Signal[]>; context?: Signal }
export interface ShortInterest { date: string; shares_short: number | null; chg_1: number | null; chg_2: number | null; chg_6: number | null;
  days_to_cover: number | null; days_to_cover_prev: number | null; pct_shares: number | null; pct_shares_prev: number | null;
  rank_1y: number | null; history: [string, number | null, number | null][] }
export interface EtfFlow { symbol: string; label: string; source: string; observations: number; date?: string; first?: string;
  aum?: number | null; flow_1d?: number | null; flow_5d?: number | null; flow_20d?: number | null; flow_60d?: number | null;
  flow_20d_pct_aum?: number | null; flow_20d_rank_3y?: number | null; down_day_flow_20d?: number | null;
  up_day_flow_20d?: number | null; history?: [string, number | null][] }
export interface Smart { as_of: string; short_interest: ShortInterest | null; rally: Rally | null; etf_flow: EtfFlow | null }
export interface Absorption { peak: string; trough: string; peak_px: number; trough_px: number; dd_pct: number; ongoing: boolean;
  falling: boolean; sessions: number; rebound_pct: number | null; as_of: string; checks: Signal[]; passed: number; available: number;
  venue: { weeks: string[]; ats_chg: number | null; wholesaler_chg: number | null; reading: string } | null;
  rebound: { sessions: number; pct: number | null; volume_vs_decline: number | null; etf_flow: number | null; retraced_pct: number | null } | null }
export interface SmartPanel { symbol: string; label: string; cftc: string | null; absorption: Absorption | null; rally: Rally | null;
  etf_flow: EtfFlow | null }
export interface SmartMarket { as_of: string; etfs: EtfFlow[]; panels: SmartPanel[]; not_collected: Record<string, string> }
