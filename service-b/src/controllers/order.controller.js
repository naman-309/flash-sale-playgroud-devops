import os from "os";
import { z } from "zod";
import prisma from "../config/prisma.js";
import { redis } from "../config/redis.js";

// Ab Zod sirf productId check karega — userId token se aayega!
const createOrderSchema = z.object({
    productId: z.number().int().positive(),
});

export const createOrder = async (req, res) => {
    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({
            error: "Invalid input",
            details: parsed.error.flatten().fieldErrors,
        });
    }

    try {
        const order = await prisma.order.create({
            data: {
                userId: req.user.userId, // Verified JWT se aaya!
                productId: parsed.data.productId,
            },
        });

        const eventPayload = {
            orderId: order.id,
            userId: order.userId,
            productId: order.productId,
            timestamp: new Date().toISOString(),
        };
        await redis.publish("order.created", JSON.stringify(eventPayload));

        return res.status(201).json({
            instance: os.hostname(),
            order,
            eventPublished: "order.created",
        });
    } catch (err) {
        console.error("createOrder error:", err);
        return res.status(500).json({ error: "Failed to create order" });
    }
};

export const getOrders = async (req, res) => {
    try {
        // Sirf logged-in user ke apne orders dikhao
        const orders = await prisma.order.findMany({
            where: { userId: req.user.userId },
            orderBy: { createdAt: "desc" },
        });
        return res.json({
            instance: os.hostname(),
            count: orders.length,
            data: orders,
        });
    } catch (err) {
        console.error("getOrders error:", err);
        return res.status(500).json({ error: "Failed to fetch orders" });
    }
};