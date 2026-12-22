// `npm run check` — syntax-checks every backend source file (fast CI gate).
import { readdirSync, statSync } from "fs";
import { join } from "path";
import { execFileSync } from "child_process";

// Syntax only. Import paths are verified by `npm run smoke`, which loads the whole app.
const ROOTS = ["src", "models", "utilities", "config", "constant", "scripts"];
const files = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.m?js$/.test(p)) files.push(p);
  }
};
ROOTS.forEach((r) => { try { walk(r); } catch { /* folder may not exist */ } });
files.push("app.js", "server.js", "socket.js", "seedAdmin.js", "multer.js");

let failed = 0;
for (const f of files) {
  try {
    execFileSync(process.execPath, ["--check", f], { stdio: "pipe" });
  } catch (e) {
    failed++;
    console.error(`✗ ${f}\n${e.stderr?.toString()}`);
  }
}
console.log(`${files.length - failed}/${files.length} files OK`);
process.exit(failed ? 1 : 0);
