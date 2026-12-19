import { explain } from "../api";
import { daysOld } from "../format";

export function ErrorBox({ error }: { error: unknown }) {
  return <div className="card error">{explain(error)} <a href="#settings">去设置</a></div>;
}

export function Freshness({ asOf, computedAt }: { asOf: string; computedAt?: string }) {
  const old = daysOld(asOf);
  return (
    <span className={old > 4 ? "fresh stale" : "fresh"}>
      数据截至 {asOf}{computedAt ? ` · 计算于 ${computedAt.replace("T", " ").slice(0, 16)} UTC` : ""}
      {old > 4 ? ` · 已 ${old} 天未更新` : ""}
    </span>
  );
}
