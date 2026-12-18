import Redis from "ioredis";

const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";

// Cache, rate limit aur sessions ke liye
export const redis = new Redis(REDIS_URL);

// Sirf Pub/Sub events sunne ke liye alag connection
export const subscriber = new Redis(REDIS_URL);

redis.on("connect", () => console.log("service-a: Redis connected"));
subscriber.on("connect", () => console.log("service-a: Redis subscriber connected"));