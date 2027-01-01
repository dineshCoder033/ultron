const seenKeys = new Map();
const DEFAULT_TTL_MS = 5 * 60 * 1000;

function checkIdempotency(key) {
  if (!key) return null;
  const entry = seenKeys.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    seenKeys.delete(key);
    return null;
  }
  return entry.response;
}

function saveIdempotency(key, response, ttlMs = DEFAULT_TTL_MS) {
  if (!key) return;
  seenKeys.set(key, { response, expiresAt: Date.now() + ttlMs });
}

module.exports = { checkIdempotency, saveIdempotency };
