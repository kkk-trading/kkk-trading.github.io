import { useEffect, useState } from "react";
import { loadConfig } from "./api";
import { Regime } from "./pages/Regime";
import { Settings } from "./pages/Settings";
import { Today } from "./pages/Today";

const PAGES = [["today", "今日读数"], ["regime", "市场环境"], ["settings", "设置"]] as const;
type Page = (typeof PAGES)[number][0];

function current(): Page {
  const h = window.location.hash.replace(/^#\/?/, "");
  return (PAGES.find(([k]) => k === h)?.[0] ?? (loadConfig() ? "today" : "settings")) as Page;
}

export function App() {
  const [page, setPage] = useState<Page>(current());
  useEffect(() => {
    const on = () => setPage(current());
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return (
    <div className="wrap">
      <header>
        <div className="brand">kkk<span>-trading</span></div>
        <nav>{PAGES.map(([k, l]) => <a key={k} href={`#${k}`} className={page === k ? "on" : ""}>{l}</a>)}</nav>
      </header>
      <main>
        {page === "today" && <Today />}
        {page === "regime" && <Regime />}
        {page === "settings" && <Settings />}
      </main>
      <footer className="muted small">个人研究工具，不构成投资建议。数据来源：Yahoo Finance、Cboe、FRED、ApeWisdom。</footer>
    </div>
  );
}
