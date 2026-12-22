// Wraps an async route handler so thrown errors / rejected promises reach
// the global error middleware — no try/catch boilerplate in controllers.
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export default asyncHandler;
