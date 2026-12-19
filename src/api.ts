// Runtime API client. The API base URL and token are entered once per device (Settings page) and kept in
// localStorage on that device only; nothing is baked into this public bundle.
export interface ApiConfig { base: string; token: string }

const KEY = "kkk.api";

export function loadConfig(): ApiConfig | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const c = JSON.parse(raw) as ApiConfig;
    return c.base && c.token ? c : null;
  } catch {
    return null;
  }
}

export function saveConfig(c: ApiConfig): void {
  localStorage.setItem(KEY, JSON.stringify({ base: normaliseBase(c.base), token: c.token.trim() }));
}

export function clearConfig(): void {
  localStorage.removeItem(KEY);
}

export function normaliseBase(b: string): string {
  return b.trim().replace(/\/+$/, "");
}

export function isAllowedBase(b: string): boolean {
  // must match the page CSP connect-src: tailnet HTTPS, or loopback for local use on the server itself
  try {
    const u = new URL(normaliseBase(b));
    if (u.protocol === "https:" && u.hostname.endsWith(".ts.net")) return true;
    return u.protocol === "http:" && (u.hostname === "127.0.0.1" || u.hostname === "localhost") && u.port === "8710";
  } catch {
    return false;
  }
}

export type ApiErrorKind = "config" | "network" | "auth" | "notfound" | "ratelimit" | "server";

export class ApiError extends Error {
  constructor(public kind: ApiErrorKind, message: string) {
    super(message);
  }
}

export function explain(e: unknown): string {
  if (!(e instanceof ApiError)) return `出错了：${String(e)}`;
  switch (e.kind) {
    case "config": return "还没有设置 API 地址和 token，请先到“设置”页填写。";
    case "network": return "连不上 API。请确认：① 这台设备已连上 Tailscale；② Chrome 弹出“访问本地网络”时点了允许；③ 服务器上 kkk-api 在运行。";
    case "auth": return "token 不对（401）。请到“设置”页重新粘贴。";
    case "notfound": return "后端还没有这项数据（可能每日更新还没跑过）。";
    case "ratelimit": return "请求太频繁，稍后再试。";
    default: return `后端出错：${e.message}`;
  }
}

export async function apiGet<T>(path: string, cfg: ApiConfig | null = loadConfig(),
                                fetchImpl: typeof fetch = fetch): Promise<T> {
  if (!cfg) throw new ApiError("config", "no config");
  let r: Response;
  try {
    r = await fetchImpl(`${cfg.base}${path}`, {
      headers: { Authorization: `Bearer ${cfg.token}` },
      credentials: "omit",
      cache: "no-store",
      referrerPolicy: "no-referrer",
    });
  } catch (err) {
    throw new ApiError("network", String(err));
  }
  if (r.status === 401) throw new ApiError("auth", "401");
  if (r.status === 404) throw new ApiError("notfound", "404");
  if (r.status === 429) throw new ApiError("ratelimit", "429");
  if (!r.ok) throw new ApiError("server", `HTTP ${r.status}`);
  return (await r.json()) as T;
}
