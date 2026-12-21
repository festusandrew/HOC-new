export function ok(res, data = null, message = 'OK', statusCode = 200, extra = {}) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    ...extra,
  });
}

export function created(res, data = null, message = 'Created') {
  return ok(res, data, message, 201);
}

export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
