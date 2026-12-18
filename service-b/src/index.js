require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const os = require("os");
const { PrismaClient } = require("@prisma/client");
const { z } = require("zod");

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 4002;

app.use(helmet());
app.use(cors());
app.use(morgan("dev"));
app.use(express.json());

// Har response pe container ID (load balancing dekhne ke liye)
app.use((req, res, next) => {
    res.setHeader("X-Instance-ID", os.hostname());
    next();
});

// Zod schema: order create karte waqt sirf valid positive numbers allow hain
const createOrderSchema = z.object({
    userId: z.number().int().positive(),
    productId: z.number().int().positive(),
});

app.get("/health", (req, res) => {
    res.json({ service: "service-b", status: "ok", instance: os.hostname() });
});

// Naya order create karo
app.post("/api/orders", async (req, res) => {
    // 1. Pehle input check karo
    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({
            error: "Invalid input",
            details: parsed.error.flatten().fieldErrors,
        });
    }

    // 2. DB mein save karo
    try {
        const order = await prisma.order.create({
            data: {
                userId: parsed.data.userId,
                productId: parsed.data.productId,
            },
        });

        res.status(201).json({
            instance: os.hostname(),
            order,
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to create order" });
    }
});

// Saare orders dekho (testing ke liye)
app.get("/api/orders", async (req, res) => {
    try {
        const orders = await prisma.order.findMany({
            orderBy: { createdAt: "desc" },
        });
        res.json({ instance: os.hostname(), count: orders.length, data: orders });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to fetch orders" });
    }
});

app.listen(PORT, () => {
    console.log(`service-b running on port ${PORT}`);
});