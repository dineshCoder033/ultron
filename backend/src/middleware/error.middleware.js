const logger = require('../utils/logger');

function errorMiddleware(err, req, res, _next) {
  const status = err.statusCode || err.status || 500;
  logger.error({ err: err.message, path: req.originalUrl, method: req.method }, 'Request error');

  res.status(status).json({
    success: false,
    error: status >= 500 ? 'Internal server error' : err.message,
    ...(process.env.NODE_ENV !== 'production' && status >= 500 ? { detail: err.message } : {}),
  });
}

module.exports = { errorMiddleware };
