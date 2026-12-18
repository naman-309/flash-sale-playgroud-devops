import { redis } from "../config/redis.js";

// Rule: Ek IP se 10 seconds mein maximum 5 requests
export const rateLimiter = async (req, res, next) => {
    const key = `ratelimit:${req.ip}`;

    try {
        const count = await redis.incr(key);

        // Sirf pehli request pe 10 second ka timer lagao
        if (count === 1) {
            await redis.expire(key, 10);
        }

        if (count > 5) {
            return res.status(429).json({
                error: "Too many requests! 10 seconds wait karo.",
            });
        }

        return next();
    } catch (err) {
        console.error("Rate limit error:", err);
        return next(); // Fail-open: Redis down ho to API block mat karo
    }
};