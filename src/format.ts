export const DIM_LABELS: Record<string, string> = {
  trend: "市场趋势", breadth: "市场广度", volume: "成交量方向", volatility: "波动率",
  options: "期权情绪", credit: "信用风险", crowding: "机构拥挤", momentum: "动量强度",
};

export function num(v: number | null | undefined, digits = 1): string {
  return v === null || v === undefined || Number.isNaN(v) ? "—" : v.toFixed(digits);
}

export function signed(v: number | null | undefined, digits = 1): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "—";
  return (v > 0 ? "+" : "") + v.toFixed(digits);
}

// 0 = fear (red) … 100 = greed (green), as in the requirements' gauge
export function scoreColor(s: number | null | undefined): string {
  if (s === null || s === undefined) return "var(--muted)";
  if (s < 20) return "#c0392b";
  if (s < 40) return "#e67e22";
  if (s < 60) return "#c9a227";
  if (s < 80) return "#7cb342";
  return "#2e7d32";
}

export function daysOld(isoDate: string, now = new Date()): number {
  const d = new Date(isoDate + "T00:00:00Z");
  return Math.floor((now.getTime() - d.getTime()) / 86_400_000);
}

export const LAYER_LABELS: Record<string, string> = {
  energy: "能源层", chips: "芯片层", infrastructure: "基础设施层", models: "模型层", applications: "应用层",
};
