# kkk-trading.github.io

Public static frontend of kkk-trading (personal market-intelligence dashboard).

**This repo holds no data and no secrets.** The page fetches everything at runtime from the owner's private API,
which is reachable only inside the owner's Tailscale network and requires a per-device token (entered on the
Settings page, stored in that browser's localStorage). Backend: private repo `kkk-trading/backend`.

```bash
npm ci && npm test && npm run build    # deploy: push to main → GitHub Actions → Pages
npm run build && npx vite preview --port 5173   # local check against http://127.0.0.1:8710 (on the server)
```
Note: `npm run dev` is blocked by the page CSP (Vite's dev server injects inline scripts); use build + preview.

## Rules for agents
- Never commit data, tokens, tailnet hostnames or `.env` files. CI fails if the bundle contains long token-like strings
  or a `*.tail*.ts.net` hostname.
- Keep the CSP in `index.html` strict (no third-party scripts, connect-src only `*.ts.net` + loopback 8710).
- Product decisions, API contract and milestones live in the backend repo (`docs/ARCHITECTURE.md`, `AGENTS.md`).
