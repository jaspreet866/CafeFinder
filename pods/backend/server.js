const express = require("express");
const cors = require("cors");
require("dotenv").config();

const { connectDatabase } = require("./config/db");
const { securityHeaders, createRateLimiter } = require("./middleware/security");

const healthRoutes = require("./routes/healthRoutes");
const authRoutes = require("./routes/authRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const placeRoutes = require("./routes/placeRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const reservationRoutes = require("./routes/reservationRoutes");
const ownerRoutes = require("./routes/ownerRoutes");
const menuRoutes = require("./routes/menuRoutes");
const hotelRoutes = require("./routes/hotelRoutes");
const coworkRoutes = require("./routes/coworkRoutes");
const wishlistRoutes = require("./routes/wishlistRoutes");
const chatRoutes = require("./routes/chatRoutes");
const adminRoutes = require("./routes/adminRoutes");
const notificationRoutes = require("./routes/notificationRoutes");

const app = express();
const port = process.env.PORT || 9000;

const extraCorsOrigins = (process.env.CORS_ORIGINS || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

app.use(
    cors({
        origin: (origin, callback) => {
            if (
                !origin ||
                /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin) ||
                /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin) ||
                /^https:\/\/[a-z0-9-]+\.onrender\.com$/i.test(origin) ||
                extraCorsOrigins.includes(origin)
            ) {
                callback(null, true);
            } else {
                callback(new Error("Not allowed by CORS"));
            }
        },
        credentials: true,
        methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "Accept"]
    })
);
app.set("trust proxy", 1);
app.use(securityHeaders);
app.use(express.json());

const authLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 30,
    message: "Too many auth attempts. Please wait a few minutes and try again."
});
const chatLimiter = createRateLimiter({
    windowMs: 5 * 60 * 1000,
    max: 40,
    message: "Too many chat requests. Please wait a moment."
});

app.use(["/api/login", "/api/register", "/api/forgot-password", "/api/reset-password"], authLimiter);
app.use("/api/chat", chatLimiter);

app.use(healthRoutes);
app.use(authRoutes);
app.use(categoryRoutes);
app.use(placeRoutes);
app.use(reviewRoutes);
app.use(reservationRoutes);
app.use(ownerRoutes);
app.use(menuRoutes);
app.use(hotelRoutes);
app.use(coworkRoutes);
app.use(wishlistRoutes);
app.use(chatRoutes);
app.use(adminRoutes);
app.use(notificationRoutes);

// 404 handler for unknown API routes
app.use("/api", (req, res) => {
    res.status(404).json({ statuscode: 0, message: "API route not found" });
});

// Global error handler
app.use((err, req, res, next) => {
    console.error("Unhandled server error:", err.message);
    if (err.message === "Not allowed by CORS") {
        return res.status(403).json({ statuscode: 0, message: "Origin not allowed by CORS" });
    }
    res.status(err.status || 500).json({
        statuscode: 0,
        message: process.env.NODE_ENV === "production" ? "Internal server error" : err.message
    });
});

app.listen(port, "0.0.0.0", () => {
    console.log(`connected to the server on port ${port}`);
    connectDatabase();
});
