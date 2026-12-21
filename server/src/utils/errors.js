export class ApiError extends Error {
  constructor(statusCode, message, code = 'ERROR', details = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
  }
}

export const badRequest = (msg, details = null) => new ApiError(400, msg, 'BAD_REQUEST', details);
export const unauthorized = (msg = 'Authentication required') => new ApiError(401, msg, 'UNAUTHORIZED');
export const forbidden = (msg = 'Forbidden') => new ApiError(403, msg, 'FORBIDDEN');
export const notFound = (msg = 'Resource not found') => new ApiError(404, msg, 'NOT_FOUND');
export const conflict = (msg = 'Resource already exists') => new ApiError(409, msg, 'CONFLICT');
export const serviceUnavailable = (msg = 'Service temporarily unavailable') =>
  new ApiError(503, msg, 'SERVICE_UNAVAILABLE');
