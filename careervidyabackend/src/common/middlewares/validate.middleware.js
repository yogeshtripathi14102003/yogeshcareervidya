import { ZodError } from "zod";

// validate({ body: zodSchema, query: zodSchema, params: zodSchema })
// Parsed (coerced + stripped) values replace the raw ones, so controllers
// only ever see whitelisted fields — no mass-assignment.
export const validate = (schemas) => (req, res, next) => {
  try {
    for (const key of ["params", "query", "body"]) {
      if (!schemas[key]) continue;
      const parsed = schemas[key].parse(req[key] ?? {});
      if (key === "query") {
        Object.keys(req.query).forEach((k) => delete req.query[k]);
        Object.assign(req.query, parsed);
      } else {
        req[key] = parsed;
      }
    }
    next();
  } catch (err) {
    if (err instanceof ZodError) {
      const errors = err.issues.map((i) => ({ field: i.path.join("."), message: i.message }));
      const message = errors[0]?.message || "Invalid input";
      return res.status(400).json({ success: false, message, msg: message, errors });
    }
    next(err);
  }
};

export default validate;
