// npm run dev:live — run the site locally against the LIVE backend (real data).
// Reads API_URL from .env.live (git-ignored). Anything you save here changes the live site.
import { readFileSync } from "node:fs";
import { spawn } from "node:child_process";

let url = "";
try {
  const m = readFileSync(new URL("../.env.live", import.meta.url), "utf8").match(/^\s*API_URL\s*=\s*(\S+)/m);
  url = m ? m[1].replace(/^["']|["']$/g, "") : "";
} catch {
  /* no file */
}
if (!url) {
  console.error("✖ Put the live address in careervidyanext/.env.live, e.g.\n   API_URL=https://your-live-api\n");
  process.exit(1);
}
console.warn("\n⚠  LIVE MODE — this local site is using the LIVE backend and LIVE database.");
console.warn("   Every add / edit / delete here changes the real website. Use `npm run dev` for testing.\n");

const child = spawn("npx", ["next", "dev", "--turbopack", ...process.argv.slice(2)], {
  stdio: "inherit",
  shell: true,
  env: { ...process.env, API_URL: url },
});
child.on("exit", (code) => process.exit(code ?? 0));
