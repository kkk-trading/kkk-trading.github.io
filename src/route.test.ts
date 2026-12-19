import { describe, expect, it } from "vitest";
import { parseRoute } from "./App";
import { heatColor } from "./pages/Stocks";
import { change } from "./pages/Macro";

describe("routes", () => {
  it("parses pages, stock symbols and history days", () => {
    expect(parseRoute("#stock/nvda", true)).toEqual({ page: "stock", arg: "NVDA" });
    expect(parseRoute("#stock/8035.T", true)).toEqual({ page: "stock", arg: "8035.T" });
    expect(parseRoute("#today/2026-12-17", true)).toEqual({ page: "today", arg: "2026-12-17" });
    expect(parseRoute("#today/garbage", true)).toEqual({ page: "today" });
    expect(parseRoute("#indices", true)).toEqual({ page: "indices" });
    expect(parseRoute("#flows", true)).toEqual({ page: "flows" });
    expect(parseRoute("", false)).toEqual({ page: "settings" });
    expect(parseRoute("#nope", true)).toEqual({ page: "today" });
  });
});

describe("helpers", () => {
  it("heat colour saturates and handles null", () => {
    expect(heatColor(null, 4)).toBe("var(--line)");
    expect(heatColor(100, 4)).toBe("rgba(46,125,50,0.93)");
    expect(heatColor(-2, 4)).toMatch(/^rgba\(192,57,43,/);
  });
  it("change over n observations", () => {
    const pts = Array.from({ length: 25 }, (_, i) => [`d${i}`, i] as [string, number]);
    expect(change(pts, 20)).toBe(20);
    expect(change(pts.slice(0, 5), 20)).toBeNull();
  });
});
