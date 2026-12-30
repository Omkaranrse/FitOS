/**
 * Lightweight sliding-window in-memory rate limiter.
 * Suitable for single-instance development/deployments.
 * For multi-instance production, replace with Redis/Upstash rate limiting.
 */
interface Bucket {
  timestamps: number[];
}

const buckets = new Map<string, Bucket>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
  now = Date.now()
): RateLimitResult {
  const bucket = buckets.get(key) ?? { timestamps: [] };
  const cutoff = now - windowMs;
  const active = bucket.timestamps.filter((t) => t > cutoff);

  if (active.length >= maxRequests) {
    const oldest = active[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    buckets.set(key, { timestamps: active });
    return { allowed: false, remaining: 0, retryAfterSec };
  }

  active.push(now);
  buckets.set(key, { timestamps: active });
  return { allowed: true, remaining: maxRequests - active.length, retryAfterSec: 0 };
}

export function resetRateLimitBuckets(): void {
  buckets.clear();
}
