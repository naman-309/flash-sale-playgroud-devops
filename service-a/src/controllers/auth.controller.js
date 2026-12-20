import jwt from "jsonwebtoken";
import prisma from "../config/prisma.js";
import { redis } from "../config/redis.js";

const REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days

const createTokens = (user) => {
    const accessToken = jwt.sign(
        { userId: user.id, email: user.email },
        process.env.JWT_ACCESS_SECRET,
        { expiresIn: "15m" }
    );

    const refreshToken = jwt.sign(
        { userId: user.id },
        process.env.JWT_REFRESH_SECRET,
        { expiresIn: "7d" }
    );

    return { accessToken, refreshToken };
};

// Step 1: User ko Google login page pe bhejo
export const googleLogin = (req, res) => {
    const params = new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID,
        redirect_uri: process.env.GOOGLE_REDIRECT_URI,
        response_type: "code",
        scope: "openid email profile",
        prompt: "select_account",
    });

    res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
};

// Step 2: Google callback -> code ke badle profile lao -> tokens do
export const googleCallback = async (req, res) => {
    const { code } = req.query;
    if (!code) return res.status(400).json({ error: "Missing OAuth code" });

    try {
        // 2a. Temporary "code" dekar Google se access_token lo
        const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({
                code,
                client_id: process.env.GOOGLE_CLIENT_ID,
                client_secret: process.env.GOOGLE_CLIENT_SECRET,
                redirect_uri: process.env.GOOGLE_REDIRECT_URI,
                grant_type: "authorization_code",
            }),
        });
        const tokenData = await tokenRes.json();

        // 2b. Google se user ka email/name fetch karo
        const userRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
            headers: { Authorization: `Bearer ${tokenData.access_token}` },
        });
        const profile = await userRes.json();

        // 2c. Postgres mein user save/update karo (upsert = hai to update, nahi to create)
        const user = await prisma.user.upsert({
            where: { googleId: profile.id },
            update: { name: profile.name, email: profile.email },
            create: {
                googleId: profile.id,
                email: profile.email,
                name: profile.name,
            },
        });

        // 2d. Apne Access + Refresh tokens banao
        const { accessToken, refreshToken } = createTokens(user);

        // 2e. Refresh token Redis mein store karo (7 din TTL)
        await redis.set(`session:${user.id}`, refreshToken, "EX", REFRESH_TTL_SECONDS);

        // 2f. Refresh token ko HttpOnly cookie mein set karo
        res.cookie("refreshToken", refreshToken, {
            httpOnly: true,
            sameSite: "lax",
            secure: false, // AWS HTTPS pe true karna
            maxAge: REFRESH_TTL_SECONDS * 1000,
        });

        // 2g. Access token JSON mein return karo (UI mein testing ke liye easy)
        // Frontend UI pe redirect karo token ke saath
        const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";

        return res.redirect(`${frontendUrl}?token=${accessToken}`);
    } catch (err) {
        console.error("OAuth callback error:", err);
        return res.status(500).json({ error: "Google login failed" });
    }
};

// Step 3: 15 min baad naya Access Token lo (Redis session check karke)
export const refreshAccessToken = async (req, res) => {
    const refreshToken = req.cookies.refreshToken;
    if (!refreshToken) return res.status(401).json({ error: "No refresh cookie" });

    try {
        const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
        const savedToken = await redis.get(`session:${decoded.userId}`);

        // Agar Redis mein key deleted hai (logout) ya match nahi karti -> block!
        if (!savedToken || savedToken !== refreshToken) {
            return res.status(401).json({ error: "Session revoked or expired" });
        }

        const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
        if (!user) return res.status(401).json({ error: "User not found" });
        const { accessToken } = createTokens(user);

        return res.json({ accessToken });
    } catch (err) {
        return res.status(401).json({ error: "Invalid refresh token" });
    }
};

// Step 4: Logout -> Redis se session DELETE + cookie clear
export const logout = async (req, res) => {
    try {
        if (!req.user?.userId) {
            return res.status(401).json({ error: "Unauthorized" });
        }
        await redis.del(`session:${req.user.userId}`);
        res.clearCookie("refreshToken", {
            httpOnly: true,
            sameSite: "lax",
            secure: false,
        });
        return res.json({ message: "Logged out! Redis session deleted." });
    } catch (err) {
        console.error("Logout error:", err);
        return res.status(500).json({ error: "Logout failed" });
    }
};