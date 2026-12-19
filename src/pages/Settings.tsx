import { useState } from "react";
import { apiGet, clearConfig, explain, isAllowedBase, loadConfig, normaliseBase, saveConfig } from "../api";

export function Settings() {
  const cur = loadConfig();
  const [base, setBase] = useState(cur?.base ?? "https://kkk-api.");
  const [token, setToken] = useState(cur?.token ?? "");
  const [msg, setMsg] = useState<string>("");

  async function test() {
    const b = normaliseBase(base);
    if (!isAllowedBase(b)) { setMsg("地址必须是 https://<机器名>.<tailnet>.ts.net（或服务器本机 http://127.0.0.1:8710）"); return; }
    if (token.trim().length < 32) { setMsg("token 太短，请粘贴服务器 .env 里的 KKK_API_TOKEN"); return; }
    setMsg("测试中…");
    try {
      await apiGet("/api/meta", { base: b, token: token.trim() });
      saveConfig({ base: b, token });
      setMsg("✅ 连接成功，已保存在这台设备的浏览器里。正在跳转到今日读数…");
      setTimeout(() => { window.location.hash = "#today"; }, 1200);
    } catch (e) {
      setMsg("❌ " + explain(e));
    }
  }

  return (
    <section className="card settings">
      <h2>连接设置（每台设备设置一次）</h2>
      <label>API 地址<input value={base} onChange={(e) => setBase(e.target.value)} spellCheck={false}
        placeholder="https://kkk-api.your-tailnet.ts.net" autoComplete="off" /></label>
      <label>API token<input value={token} onChange={(e) => setToken(e.target.value)} type="password"
        spellCheck={false} autoComplete="off" placeholder="服务器 .env 里的 KKK_API_TOKEN" /></label>
      <div className="row">
        <button className="primary" onClick={test}>测试并保存</button>
        {cur && <button onClick={() => { clearConfig(); setToken(""); setMsg("已清除这台设备上的设置。"); }}>清除</button>}
      </div>
      {msg && <p>{msg}</p>}
      <div className="muted small">
        <p>这个网页本身是公开的静态页面，不含任何数据。数据只从你自己的服务器 API 读取：</p>
        <ul>
          <li>API 只在你的 Tailscale 网络（tailnet）里可达，设备要先连上 Tailscale；</li>
          <li>Chrome 第一次会询问是否允许访问本地网络，选“允许”；</li>
          <li>token 只存在本机浏览器（localStorage），不会上传到别处。换设备要重新粘贴。</li>
        </ul>
      </div>
    </section>
  );
}
