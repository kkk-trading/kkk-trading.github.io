// CI guard for a PUBLIC repo: fail if the built bundle contains anything that looks like an API token
// (random 40+ char strings mixing lower, upper and digits) or a tailnet hostname.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const files = readdirSync("dist", { recursive: true }).map(String).filter((f) => /\.(js|html|css)$/.test(f));
let bad = 0;
for (const f of files) {
  const text = readFileSync(join("dist", f), "utf8");
  for (const m of text.matchAll(/[A-Za-z0-9_-]{40,}/g)) {
    const s = m[0];
    if (/[a-z]/.test(s) && /[A-Z]/.test(s) && /[0-9]/.test(s) && !/^[A-Za-z_]+[0-9]*$/.test(s)) {
      console.error(`token-like string in ${f}: ${s.slice(0, 6)}…`); bad++;
    }
  }
  if (/[a-z0-9-]+\.tail[a-z0-9]+\.ts\.net/.test(text)) { console.error(`tailnet hostname in ${f}`); bad++; }
}
if (bad) process.exit(1);
console.log(`bundle check ok (${files.length} files)`);
