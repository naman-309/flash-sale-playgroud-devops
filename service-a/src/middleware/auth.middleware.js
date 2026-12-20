import jwt from "jsonwebtoken";

export const requireAuth = (req, res, next) => {
    const authHeader = req.headers.authorization;

    // Header "Bearer <token>" format mein hona chahiye
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ error: "Missing Access Token" });
    }

    const token = authHeader.split(" ")[1];

    try {
        // Signature verify karo (Redis/DB call ki zaroorat nahi!)
        const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
        req.user = decoded; // { userId, email }
        return next();
    } catch (err) {
        return res.status(401).json({ error: "Invalid or expired Access Token" });
    }
};

export const authMiddleware = requireAuth;
export default requireAuth;
