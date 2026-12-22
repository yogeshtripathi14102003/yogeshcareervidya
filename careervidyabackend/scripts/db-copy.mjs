// Copy one MongoDB database into another — e.g. live (Atlas) → your laptop.
//
//   node scripts/db-copy.mjs --from .env --to .env.local
//   npm run db:copy-live-to-local
//
// Both database addresses are read from env files (MONGODB=...) and never printed.
// Safety:
//   • the SOURCE is only read (find); nothing on it is written, updated or deleted
//   • the TARGET must not be a live Atlas database, and must differ from the source
//   • only collections that exist in the source are replaced in the target
import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import dns from "node:dns";
import mongoose from "mongoose";

// Some networks cannot resolve Atlas SRV records with the default DNS (same fix as src/config/db.js).
try {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
} catch {}

const arg = (name, def) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : def;
};
const fromFile = arg("from", ".env");
const toFile = arg("to", ".env.local");
const batchSize = Number(arg("batch", 1000));

const readUri = (file) => {
  const full = path.resolve(process.cwd(), file);
  if (!fs.existsSync(full)) throw new Error(`${file} not found`);
  const uri = dotenv.parse(fs.readFileSync(full)).MONGODB;
  if (!uri) throw new Error(`${file} has no MONGODB=`);
  return uri;
};
// host/db only — user and password are never shown
const label = (uri) => {
  const m = uri.match(/^mongodb(?:\+srv)?:\/\/(?:[^@/]*@)?([^/?]+)\/?([^?]*)/i);
  return `${m?.[1] || "?"}/${m?.[2] || "(default)"}`;
};
const isAtlas = (uri) => /^mongodb\+srv:/i.test(uri) || /\.mongodb\.net/i.test(uri);

const sourceUri = readUri(fromFile);
const targetUri = readUri(toFile);
if (isAtlas(targetUri)) {
  console.error(`❌ Target (${toFile}) is a live Atlas database — refusing to write to it.`);
  process.exit(1);
}
if (label(sourceUri) === label(targetUri)) {
  console.error("❌ Source and target are the same database.");
  process.exit(1);
}

console.log(`Copying  ${label(sourceUri)}  →  ${label(targetUri)}   (source is read-only)`);
const source = await mongoose.createConnection(sourceUri, { readPreference: "secondaryPreferred", serverSelectionTimeoutMS: 15000 }).asPromise();
const target = await mongoose.createConnection(targetUri, { serverSelectionTimeoutMS: 15000 }).asPromise();

try {
  const collections = (await source.db.listCollections({}, { nameOnly: true }).toArray())
    .map((c) => c.name)
    .filter((n) => !n.startsWith("system."))
    // --only universities,courses  → copy just these collections
    .filter((n) => !arg("only") || arg("only").split(",").map((s) => s.trim()).includes(n))
    .sort();

  let total = 0;
  for (const name of collections) {
    const from = source.db.collection(name);
    const to = target.db.collection(name);
    await to.deleteMany({}); // target only
    let batch = [];
    let count = 0;
    for await (const doc of from.find({}, { batchSize })) {
      batch.push(doc);
      if (batch.length >= batchSize) {
        await to.insertMany(batch, { ordered: false });
        count += batch.length;
        batch = [];
      }
    }
    if (batch.length) {
      await to.insertMany(batch, { ordered: false });
      count += batch.length;
    }
    total += count;
    console.log(`  ${name.padEnd(32)} ${count}`);
  }
  console.log(`✅ Copied ${total} documents in ${collections.length} collections. Indexes are rebuilt when the API starts (autoIndex in development).`);
} finally {
  await source.close();
  await target.close();
}
