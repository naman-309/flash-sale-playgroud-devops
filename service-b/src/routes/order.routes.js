import { Router } from "express";
import { createOrder, getOrders } from "../controllers/order.controller.js";
// import { rateLimiter } from "../middlewares/rateLimit.middleware.js";
import { rateLimiter } from "../middleware/rateLimit.middleware.js";

const router = Router();

// POST /api/orders (rate limited)
router.post("/", rateLimiter, createOrder);

// GET /api/orders
router.get("/", getOrders);

export default router;