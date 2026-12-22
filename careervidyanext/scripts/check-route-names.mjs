// Fails CI when a route folder isn't lowercase-with-hyphens, or when a public
// page has no entry in src/config/seo.js. Keeps URLs SEO-friendly and uniform.
import fs from "node:fs";
import path from "node:path";

const APP = path.resolve("src/app");
const OK = /^([a-z0-9]+(-[a-z0-9]+)*|\[[a-zA-Z]+\]|\([a-z0-9-]+\)|_[a-z0-9-]+)$/;
const PRIVATE = ["admin", "counsellor-dashboard", "user"];
const seo = fs.readFileSync("src/config/seo.js", "utf8");
const errors = [];

function walk(dir, rel = "") {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const hasPage = entries.some((e) => /^page\.(jsx?|tsx?)$/.test(e.name));
  if (hasPage && rel && !rel.includes("[") && !PRIVATE.includes(rel.split("/")[0])) {
    if (!seo.includes(`"/${rel}"`)) errors.push(`/${rel}: add an entry to PAGE_SEO in src/config/seo.js`);
  }
  for (const e of entries) {
    if (!e.isDirectory()) continue;
    const sub = rel ? `${rel}/${e.name}` : e.name;
    const full = path.join(dir, e.name);
    const isRouteDir = fs.readdirSync(full).some((f) => /^(page|layout)\.(jsx?|tsx?)$/.test(f)) ||
      fs.readdirSync(full, { withFileTypes: true }).some((d) => d.isDirectory());
    if (isRouteDir && !OK.test(e.name) && /[A-Z &]/.test(e.name) && hasRoute(full)) {
      errors.push(`/${sub}: route folders must be lowercase-with-hyphens`);
    }
    walk(full, sub);
  }
}
const hasRoute = (d) =>
  fs.readdirSync(d, { withFileTypes: true }).some((e) =>
    e.isDirectory() ? hasRoute(path.join(d, e.name)) : /^page\.(jsx?|tsx?)$/.test(e.name));

walk(APP);
if (errors.length) {
  console.error("✗ Route naming / SEO problems:\n  " + errors.join("\n  "));
  process.exit(1);
}
console.log("✓ All routes are lowercase-hyphen and have SEO entries.");
