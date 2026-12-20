import express from "express";
import cookieParser from "cookie-parser";
// import authRoutes from "./routes/auth.routes.js";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import os from "os";
// import productRoutes from "./routes/product.routes.js";
import productRoutes from "./routes/product.routes.js"
import authRoutes from "./routes/auth.routes.js"
const app = express();
// Global middlewares
app.use(helmet());

app.use(
    cors({
        origin: "http://localhost:3000",
        credentials: true,
        exposedHeaders: ["X-Cache", "X-Instance-ID"],
    })
);
app.use(morgan("dev"));
app.use(express.json());

// Har response pe container ID header
app.use((req, res, next) => {
    res.setHeader("X-Instance-ID", os.hostname());
    next();
});
app.use(cookieParser());
app.use("/api/auth", authRoutes);
// Health check
app.get("/health", (req, res) => {
    res.json({ service: "service-a", status: "ok", instance: os.hostname() });
});

// Routes
app.use("/api/products", productRoutes);

export default app;