import { Router } from "express";
import {
    googleLogin,
    googleCallback,
    refreshAccessToken,
    logout,
} from "../controllers/auth.controller.js";

// import { requireAuth } from "../middleware/auth.middleware.js";
import { requireAuth } from "../middleware/auth.middleware.js";
const router = Router();

router.get("/google", googleLogin);
router.get("/google/callback", googleCallback);
router.post("/refresh", refreshAccessToken);
router.post("/logout", requireAuth, logout);

export default router;