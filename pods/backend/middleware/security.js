const securityHeaders = (req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
};

const createRateLimiter = ({ windowMs = 15 * 60 * 1000, max = 30, message = "Too many requests, please try again later." } = {}) => {
    const hits = new Map();

    // Periodically clean expired entries to prevent unbounded memory growth
    const cleanupTimer = setInterval(() => {
        const now = Date.now();
        for (const [ip, entry] of hits.entries()) {
            if (now >= entry.resetAt) hits.delete(ip);
        }
    }, windowMs);
    if (cleanupTimer.unref) cleanupTimer.unref();

    return (req, res, next) => {
        const key = req.ip || req.headers["x-forwarded-for"] || "unknown";
        const now = Date.now();
        const entry = hits.get(key);

        if (!entry || now >= entry.resetAt) {
            hits.set(key, { count: 1, resetAt: now + windowMs });
            return next();
        }

        if (entry.count >= max) {
            return res.status(429).json({ statuscode: 0, message });
        }

        entry.count += 1;
        next();
    };
};

module.exports = { securityHeaders, createRateLimiter };
