// Best-effort flood control for the public endpoints. Serverless instances come
// and go, so this only holds within one warm instance — it blunts a naive
// script, it is not a defence against a determined one. Put a CAPTCHA in front
// of the forms if this ever becomes a real target.

const RATE_WINDOW_MS = 60_000;

/** A limiter allowing `limit` hits per IP per minute. Each endpoint gets its own. */
export function createRateLimiter(limit = 5) {
  const recent = new Map();
  return function rateLimited(ip) {
    const now = Date.now();
    const hits = (recent.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
    hits.push(now);
    recent.set(ip, hits);
    // Keep the map from growing without bound on a long-lived instance.
    if (recent.size > 500) {
      for (const [k, v] of recent) if (!v.some((t) => now - t < RATE_WINDOW_MS)) recent.delete(k);
    }
    return hits.length > limit;
  };
}

export function clientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd) return fwd.split(',')[0].trim();
  return req.socket?.remoteAddress || 'unknown';
}
