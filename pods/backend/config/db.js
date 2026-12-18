const mongoose = require("mongoose");

async function connectDatabase() {
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) {
        console.error("MongoDB connection failed: MONGODB_URI is not set in .env");
        return;
    }

    try {
        await mongoose.connect(mongoUri);
        console.log("connected to MongoDB");
    } catch (error) {
        console.error("MongoDB connection failed:", error.message);
    }
}

module.exports = { connectDatabase };
