import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import os from "os";
// import orderRoutes from "./routes/order.routes.js";
import orderRoutes from "./routes/order.routes.js"
const app = express();

app.use(helmet());
app.use(
    cors({
        origin: "http://localhost:3000",
        credentials: true,
        exposedHeaders: ["X-Cache", "X-Instance-ID"],
    })
); app.use(morgan("dev"));
app.use(express.json());

app.use((req, res, next) => {
    res.setHeader("X-Instance-ID", os.hostname());
    next();
});

app.get("/health", (req, res) => {
    res.json({ service: "service-b", status: "ok", instance: os.hostname() });
});

app.use("/api/orders", orderRoutes);

export default app;