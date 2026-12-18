const express = require("express");
const cors = require("cors");
require("dotenv").config();

const { connectDatabase } = require("./config/db");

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
app.use(express.json());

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

app.listen(port, "0.0.0.0", () => {
    console.log(`connected to the server on port ${port}`);
    connectDatabase();
});
