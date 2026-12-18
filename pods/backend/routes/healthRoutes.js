const express = require("express");
const mongoose = require("mongoose");

const router = express.Router();

router.get("/", (req, res) => {
    res.status(200).json({
        status: "OK",
        message: "CafeFinder (WorkWave) backend is running",
        timestamp: new Date().toISOString()
    });
});

router.get("/api/health", (req, res) => {
    const dbState = mongoose.connection.readyState;
    const dbStatusMap = {
        0: "disconnected",
        1: "connected",
        2: "connecting",
        3: "disconnecting"
    };
    const isDbConnected = dbState === 1;

    res.status(isDbConnected ? 200 : 503).json({
        status: isDbConnected ? "OK" : "DEGRADED",
        message: isDbConnected
            ? "CafeFinder backend is running"
            : "Backend is running, but database is unavailable",
        database: dbStatusMap[dbState] || "unknown",
        timestamp: new Date().toISOString()
    });
});

module.exports = router;
