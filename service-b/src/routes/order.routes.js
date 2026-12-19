import { Router } from "express";
import { createOrder, getOrders } from "../controllers/order.controller.js";
// import requireAuth from "../middlewares/auth.middleware.js";
import { rateLimiter } from "../middleware/rateLimit.middleware.js";
import { requireAuth } from "../middleware/auth.middleware.js";
const router = Router();

// Order: pehle auth check, fir rate limit, fir order create
router.post("/", requireAuth, rateLimiter, createOrder);

// GET /api/orders (protected)
router.get("/", requireAuth, getOrders);

export default router;