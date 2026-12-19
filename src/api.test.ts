import { describe, expect, it } from "vitest";
import { ApiError, apiGet, isAllowedBase, normaliseBase } from "./api";

const cfg = { base: "https://kkk-api.tail1234.ts.net", token: "x".repeat(40) };
const resp = (status: number, body: unknown = {}) =>
  (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;

describe("api", () => {
  it("only allows tailnet https or local loopback", () => {
    expect(isAllowedBase("https://kkk-api.tail1234.ts.net/")).toBe(true);
    expect(isAllowedBase("http://kkk-api.tail1234.ts.net")).toBe(false);
    expect(isAllowedBase("https://evil.example")).toBe(false);
    expect(isAllowedBase("http://127.0.0.1:8710")).toBe(true);
    expect(normaliseBase(" https://a.ts.net// ")).toBe("https://a.ts.net");
  });
  it("sends bearer token and no cookies", async () => {
    let seen: RequestInit | undefined;
    const f = (async (_u: string, init: RequestInit) => { seen = init; return new Response("{\"ok\":1}"); }) as unknown as typeof fetch;
    expect(await apiGet("/api/meta", cfg, f)).toEqual({ ok: 1 });
    expect((seen!.headers as Record<string, string>).Authorization).toBe(`Bearer ${cfg.token}`);
    expect(seen!.credentials).toBe("omit");
  });
  it("maps errors", async () => {
    await expect(apiGet("/x", null)).rejects.toMatchObject({ kind: "config" });
    await expect(apiGet("/x", cfg, resp(401))).rejects.toMatchObject({ kind: "auth" });
    await expect(apiGet("/x", cfg, resp(404))).rejects.toMatchObject({ kind: "notfound" });
    const net = (async () => { throw new TypeError("Failed to fetch"); }) as unknown as typeof fetch;
    await expect(apiGet("/x", cfg, net)).rejects.toBeInstanceOf(ApiError);
  });
});
