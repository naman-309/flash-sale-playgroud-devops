require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const os = require("os");
const { PrismaClient } = require("@prisma/client");

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 4001;

app.use(helmet());
app.use(cors());
app.use(morgan("dev"));
app.use(express.json());

app.use((req, res, next) => {
    res.setHeader("X-Instance-ID", os.hostname());
    next();
});

app.get("/health", (req, res) => {
    res.json({ service: "service-a", status: "ok", instance: os.hostname() });
});

// Naya endpoint: saare products PostgreSQL se laao
app.get("/api/products", async (req, res) => {
    try {
        const products = await prisma.product.findMany();
        res.json({
            instance: os.hostname(),
            count: products.length,
            data: products,
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to fetch products" });
    }
});

app.listen(PORT, () => {
    console.log(`service-a running on port ${PORT}`);
});