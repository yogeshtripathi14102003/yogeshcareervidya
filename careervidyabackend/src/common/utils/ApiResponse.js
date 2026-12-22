// Uniform success envelope: { success: true, message, data, meta }
// Modules can still add legacy keys (e.g. `videos`, `count`) via `extra`
// so existing frontend pages keep working during migration.
export const sendSuccess = (res, { status = 200, message, data, meta, extra } = {}) =>
  res.status(status).json({
    success: true,
    ...(message && { message }),
    ...(data !== undefined && { data }),
    ...(meta && { meta }),
    ...extra,
  });

export const created = (res, opts = {}) => sendSuccess(res, { status: 201, ...opts });
