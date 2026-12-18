import { subscriber, redis } from "../config/redis.js";
import { PRODUCTS_CACHE_KEY } from "../controllers/product.controller.js";

export const startOrderSubscriber = () => {
    subscriber.subscribe("order.created", (err) => {
        if (err) {
            console.error("Failed to subscribe to order.created:", err);
        } else {
            console.log("Subscribed to channel: order.created");
        }
    });

    subscriber.on("message", async (channel, message) => {
        if (channel === "order.created") {
            const event = JSON.parse(message);
            console.log("EVENT RECEIVED (order.created):", event);

            await redis.del(PRODUCTS_CACHE_KEY);
            console.log("Cache invalidated:", PRODUCTS_CACHE_KEY);
        }
    });
};