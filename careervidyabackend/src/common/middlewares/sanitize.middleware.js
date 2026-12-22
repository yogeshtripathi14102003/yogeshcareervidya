// Strips Mongo operator-injection keys ("$gt", "a.b") from body/query/params.
const clean = (value, depth = 0) => {
  if (depth > 10) return undefined; // refuse absurdly deep payloads
  if (Array.isArray(value)) return value.map((v) => clean(v, depth + 1));
  if (value && typeof value === "object" && !(value instanceof Date) && !Buffer.isBuffer(value)) {
    const out = {};
    for (const key of Object.keys(value)) {
      if (key.startsWith("$") || key.includes(".") || key === "__proto__" || key === "constructor" || key === "prototype") continue;
      out[key] = clean(value[key], depth + 1);
    }
    return out;
  }
  return value;
};

export const sanitizeInputs = (req, _res, next) => {
  if (req.body) req.body = clean(req.body);
  if (req.query) {
    const cleaned = clean(req.query);
    Object.keys(req.query).forEach((k) => delete req.query[k]);
    Object.assign(req.query, cleaned);
  }
  if (req.params) req.params = clean(req.params);
  next();
};

export default sanitizeInputs;
