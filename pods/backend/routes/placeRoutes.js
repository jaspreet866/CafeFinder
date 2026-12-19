const express = require("express");
const Place = require("../models/Place");
const { upload } = require("../config/cloudinary");
const { authenticateToken, requireRole, isSelfOrAdmin } = require("../middleware/auth");

const router = express.Router();

router.post("/api/place", authenticateToken, requireRole("Owner", "Admin"), upload.array("images", 10), async (req, res) => {
    try {
        if (!req.files || req.files.length === 0) {
            return res.status(400).send({ statuscode: 0, message: "image is required" });
        }

        const latVal = Number(req.body.lat) || 28.6139;
        const lngVal = Number(req.body.lng) || 77.2090;

        const result = new Place({
            Placename: req.body.name,
            About: req.body.about,
            Type: req.body.type,
            Rating: Number(req.body.rating) || 4.5,
            WiFi: req.body.wifi === "true" || req.body.wifi === true,
            Meeting: req.body.meeting === "true" || req.body.meeting === true,
            Gaming: req.body.gaming === "true" || req.body.gaming === true,
            Address: req.body.address,
            City: req.body.city,
            Image: req.files.map((file) => file.path),
            Location: {
                lat: latVal,
                lng: lngVal
            },
            OwnerId: req.user.usrtype === "Admin" ? (req.body.ownerId || String(req.user.id)) : String(req.user.id),
            OwnerEmail: req.user.usrtype === "Admin" ? (req.body.ownerEmail || req.user.mail || "") : (req.user.mail || "")
        });
        const response = await result.save();
        if (response) {
            res.send({ statuscode: 1, imageCount: req.files.length, data: response });
        } else {
            res.send({ statuscode: 0 });
        }
    } catch (error) {
        console.log(error);
        res.status(500).send({ statuscode: 0, message: "place not added" });
    }
});

router.get("/api/allplaces", async (req, res) => {
    try {
        const result = await Place.find().sort({ _id: -1 });
        res.send({ statuscode: 1, data: result || [] });
    } catch (err) {
        res.status(500).send({ statuscode: 0, message: err.message });
    }
});

router.get("/api/owner/places/:ownerId", authenticateToken, requireRole("Owner", "Admin"), async (req, res) => {
    try {
        const ownerId = req.params.ownerId;
        if (!isSelfOrAdmin(req, ownerId)) {
            return res.status(403).send({ statuscode: 0, message: "Forbidden" });
        }
        const ownerEmail = req.user.usrtype === "Admin" ? (req.query.email || "") : (req.user.mail || req.query.email || "");
        const result = await Place.find({
            $or: [
                { OwnerId: ownerId },
                { OwnerEmail: { $exists: true, $eq: ownerEmail, $ne: "" } }
            ]
        }).sort({ _id: -1 });
        res.send({ statuscode: 1, data: result || [] });
    } catch (err) {
        res.status(500).send({ statuscode: 0, message: err.message });
    }
});

router.get("/api/showplace", async (req, res) => {
    const result = await Place.find().sort({ _id: -1 }).limit(6);
    if (result) {
        res.send({ statuscode: 1, data: result });
    } else {
        res.send({ statuscode: 0 });
    }
});

router.delete("/api/removeplace/:id", authenticateToken, requireRole("Owner", "Admin"), async (req, res) => {
    try {
        const existing = await Place.findById(req.params.id);
        if (!existing) {
            return res.send({ statuscode: 0 });
        }
        if (!isSelfOrAdmin(req, existing.OwnerId) && existing.OwnerEmail !== req.user.mail) {
            return res.status(403).send({ statuscode: 0, message: "Forbidden" });
        }
        const result = await Place.deleteOne({ _id: req.params.id });
        res.send({ statuscode: result.deletedCount > 0 ? 1 : 0 });
    } catch (err) {
        res.status(500).send({ statuscode: 0, message: err.message });
    }
});

router.get("/api/gaming", async (req, res) => {
    const result = await Place.find({ Gaming: true });
    if (result) {
        res.send({ statuscode: 1, data: result });
    } else {
        res.send({ statuscode: 0 });
    }
});

router.get("/api/gamingandcafe", async (req, res) => {
    const result = await Place.find({
        Gaming: true,
        Meeting: true
    });
    if (result) {
        res.send({ statuscode: 1, data: result });
    } else {
        res.send({ statuscode: 0 });
    }
});

router.get("/api/related/:id", async (req, res) => {
    const result = await Place.find({ Type: req.params.id });
    if (result) {
        res.send({ statuscode: 1, data: result });
    } else {
        res.send({ statuscode: 0 });
    }
});

router.get("/api/showplace2/:id", async (req, res) => {
    try {
        const result = await Place.findOne({ _id: req.params.id });
        if (result) {
            res.send({ statuscode: 1, data: result });
        } else {
            res.send({ statuscode: 0 });
        }
    } catch (error) {
        console.log(error);
        res.status(500).send({ statuscode: 0, message: "place not found" });
    }
});

module.exports = router;
