const jwt = require('jsonwebtoken');
const env = require('../config/environment');

function authMiddleware(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    // Allow local dev user fallback when no token is provided in non-production
    if (env.nodeEnv !== 'production') {
      req.user = { id: req.headers['x-user-id'] || 'user_001', role: 'owner' };
      return next();
    }
    return res.status(401).json({ success: false, error: 'Authentication required' });
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    req.user = { id: payload.sub || payload.id, email: payload.email };
    return next();
  } catch (err) {
    return res.status(401).json({ success: false, error: 'Invalid or expired token' });
  }
}

module.exports = { authMiddleware };
