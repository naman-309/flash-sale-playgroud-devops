import os from "os";
// import prisma from "../config/prisma.js";
import { redis } from "../config/redis.js";
import prisma from "../config/prisma.js";
export const PRODUCTS_CACHE_KEY = "products:all";
export const getProducts = async (req, res) => {
    try {
        // 1. Pehle Redis check karo
        const cached = await redis.get(PRODUCTS_CACHE_KEY);
        if (cached) {
            res.setHeader("X-Cache", "HIT");
            return res.json({
                instance: os.hostname(),
                source: "redis-cache",
                data: JSON.parse(cached),
            });
        }

        // 2. Cache MISS -> PostgreSQL se fetch karo
        const products = await prisma.product.findMany();

        // 3. Redis mein 60 seconds ke liye save karo
        await redis.set(PRODUCTS_CACHE_KEY, JSON.stringify(products), "EX", 60);

        res.setHeader("X-Cache", "MISS");
        return res.json({
            instance: os.hostname(),
            source: "postgres-db",
            data: products,
        });
    } catch (err) {
        console.error("getProducts error:", err);
        return res.status(500).json({ error: "Failed to fetch products" });
    }
};