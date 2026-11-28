package ca.macromap.api.ratelimit;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Token bucket per key (client IP). Each key gets {@code capacity} requests that refill evenly over {@code periodMillis}.
 * The map is capped so a flood of distinct IPs can't grow memory without bound.
 */
public class RateLimiter {

    private static final int MAX_KEYS = 10_000;

    private final int capacity;
    private final double refillPerMilli;
    private final Map<String, Bucket> buckets = new LinkedHashMap<>(16, 0.75f, true) {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, Bucket> eldest) {
            return size() > MAX_KEYS; // least recently used key goes first
        }
    };

    public RateLimiter(int capacity, long periodMillis) {
        this.capacity = capacity;
        this.refillPerMilli = (double) capacity / periodMillis;
    }

    /** True if the request may go ahead, and spends one token for it. */
    public synchronized boolean tryAcquire(String key, long nowMillis) {
        Bucket b = buckets.computeIfAbsent(key, k -> new Bucket(capacity, nowMillis));
        b.tokens = Math.min(capacity, b.tokens + (nowMillis - b.updatedAt) * refillPerMilli);
        b.updatedAt = nowMillis;
        if (b.tokens < 1) return false;
        b.tokens -= 1;
        return true;
    }

    private static final class Bucket {
        double tokens;
        long updatedAt;

        Bucket(double tokens, long updatedAt) {
            this.tokens = tokens;
            this.updatedAt = updatedAt;
        }
    }
}
