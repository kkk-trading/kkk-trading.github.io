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
