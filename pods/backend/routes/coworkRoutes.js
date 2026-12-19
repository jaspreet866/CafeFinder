const express = require("express");
const CoworkingSpace = require("../models/CoworkingSpace");
const { authenticateToken, requireRole } = require("../middleware/auth");

const router = express.Router();

router.post("/api/cowork", authenticateToken, async (req, res) => {
    const result = new CoworkingSpace({
        Name: req.body.name,
        Email: req.body.email,
        Phone: req.body.phone,
        SpaceType: req.body.type
    });
    const response = await result.save();
    if (response) {
        res.send({ statuscode: 1 });
    } else {
        res.send({ statuscode: 0 });
    }
});

router.get("/api/cowork", authenticateToken, requireRole("Admin"), async (req, res) => {
    try {
        const result = await CoworkingSpace.find().sort({ _id: -1 });
        res.send({ statuscode: 1, data: result || [] });
    } catch (err) {
        res.status(500).send({ statuscode: 0, message: err.message });
    }
});

router.delete("/api/cowork/:id", authenticateToken, requireRole("Admin"), async (req, res) => {
    try {
        const result = await CoworkingSpace.deleteOne({ _id: req.params.id });
        res.send({ statuscode: result.deletedCount > 0 ? 1 : 0 });
    } catch (err) {
        res.status(500).send({ statuscode: 0, message: err.message });
    }
});

module.exports = router;
