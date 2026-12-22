// Fails (exit 1) if the backend's address leaked into anything the browser
// downloads (.next/static). Runs in CI after `next build`; run locally with
//   npm run check:exposure
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = ".next/static";
const forbidden = new Set([
  "api.careervidya.in", "localhost:8080", "127.0.0.1:8080", "//api:8080",
  // database addresses must never be anywhere near the browser
  "mongodb://", "mongodb+srv://", ".mongodb.net", "redis://",
]);
if (process.env.API_URL) forbidden.add(process.env.API_URL.replace(/^https?:/, "").replace(/\/+$/, ""));

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

let files;
try {
  files = walk(ROOT).filter((f) => /\.(js|css|html|json|txt)$/.test(f));
} catch {
  console.error(`✗ ${ROOT} not found: run "npm run build" first.`);
  process.exit(1);
}

const hits = [];
for (const f of files) {
  const text = readFileSync(f, "utf8");
  for (const needle of forbidden) if (text.includes(needle)) hits.push(`${f}  →  ${needle}`);
}

if (hits.length) {
  console.error(`✗ Backend address found in browser bundles (${hits.length}):\n  ${hits.join("\n  ")}`);
  process.exit(1);
}
console.log(`✓ Checked ${files.length} browser files: no backend address exposed.`);
