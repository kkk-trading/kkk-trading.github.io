import { useEffect, useState } from "react";
import { loadConfig } from "./api";
import { Flows } from "./pages/Flows";
import { Indices } from "./pages/Indices";
import { Macro } from "./pages/Macro";
import { Regime } from "./pages/Regime";
import { Settings } from "./pages/Settings";
import { Stock } from "./pages/Stock";
import { Stocks } from "./pages/Stocks";
import { Today } from "./pages/Today";

const NAV = [["today", "今日读数"], ["regime", "市场环境"], ["indices", "指数"], ["stocks", "股票池"], ["flows", "资金流向"], ["macro", "宏观"], ["settings", "设置"]] as const;
type Route = { page: (typeof NAV)[number][0] | "stock"; arg?: string };

// hash routes: #today, #stocks, #stock/NVDA, ...
export function parseRoute(hash: string, hasConfig: boolean): Route {
  const [head, ...rest] = hash.replace(/^#\/?/, "").split("/");
  if (head === "stock" && rest[0]) return { page: "stock", arg: decodeURIComponent(rest[0]).toUpperCase() };
  if (head === "today" && /^\d{4}-\d{2}-\d{2}$/.test(rest[0] ?? "")) return { page: "today", arg: rest[0] };
  const hit = NAV.find(([k]) => k === head);
  return { page: hit ? hit[0] : hasConfig ? "today" : "settings" };
}

export function App() {
  const [route, setRoute] = useState<Route>(parseRoute(window.location.hash, !!loadConfig()));
  useEffect(() => {
    const on = () => {
      const next = parseRoute(window.location.hash, !!loadConfig());
      setRoute((prev) => { if (prev.page !== next.page) window.scrollTo(0, 0); return next; }); // keep scroll when only the day changes
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  const navOn = route.page === "stock" ? "stocks" : route.page;
  return (
    <div className="wrap">
      <header>
        <div className="brand">kkk<span>-trading</span></div>
        <nav>{NAV.map(([k, l]) => <a key={k} href={`#${k}`} className={navOn === k ? "on" : ""}>{l}</a>)}</nav>
      </header>
      <main>
        {route.page === "today" && <Today day={route.arg} />}
        {route.page === "indices" && <Indices />}
        {route.page === "regime" && <Regime />}
        {route.page === "stocks" && <Stocks />}
        {route.page === "stock" && route.arg && <Stock key={route.arg} symbol={route.arg} />}
        {route.page === "flows" && <Flows />}
        {route.page === "macro" && <Macro />}
        {route.page === "settings" && <Settings />}
      </main>
      <footer className="muted small">个人研究工具，不构成投资建议。数据来源：Yahoo Finance、Cboe、FRED、CFTC、FINRA、美联储、BEA、ApeWisdom、Wikimedia。</footer>
    </div>
  );
}
