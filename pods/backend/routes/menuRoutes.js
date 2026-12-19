const express = require("express");
const MenuItem = require("../models/MenuItem");
const Place = require("../models/Place");
const { upload } = require("../config/cloudinary");
const { authenticateToken, requireRole } = require("../middleware/auth");

const router = express.Router();

const canManagePlace = async (req, placeId) => {
    if (req.user.usrtype === "Admin") return true;
    if (!placeId) return false;
    const pl = await Place.findById(placeId).catch(() => null);
    return Boolean(
        pl && (String(pl.OwnerId) === String(req.user.id) || (pl.OwnerEmail && pl.OwnerEmail === req.user.mail))
    );
};

router.get("/api/menu/:placeId", async (req, res) => {
    try {
        const items = await MenuItem.find({ PlaceID: req.params.placeId }).sort({ _id: -1 });
        res.send({ statuscode: 1, data: items || [] });
    } catch (err) {
        res.status(500).send({ statuscode: 0, message: err.message });
    }
});

router.post("/api/menu", authenticateToken, requireRole("Owner", "Admin"), upload.single("pic"), async (req, res) => {
    try {
        const allowed = await canManagePlace(req, req.body.placeId);
        if (!allowed) {
            return res.status(403).send({ statuscode: 0, message: "Forbidden: you do not own this place" });
        }
        const item = new MenuItem({
            PlaceID: req.body.placeId,
            Name: req.body.name,
            Category: req.body.category || "Beverage",
            Price: Number(req.body.price) || 0,
            Description: req.body.description || "",
            IsVeg: req.body.isVeg === "true" || req.body.isVeg === true,
            InStock: true,
            Image: req.file ? req.file.path : (req.body.image || "")
        });
        const saved = await item.save();
        res.send({ statuscode: 1, data: saved });
    } catch (err) {
        console.error("Menu save error:", err);
        res.status(500).send({ statuscode: 0, message: err.message });
    }
});

router.delete("/api/menu/:id", authenticateToken, requireRole("Owner", "Admin"), async (req, res) => {
    try {
        const item = await MenuItem.findById(req.params.id);
        if (!item) return res.send({ statuscode: 0 });
        const allowed = await canManagePlace(req, item.PlaceID);
        if (!allowed) {
            return res.status(403).send({ statuscode: 0, message: "Forbidden: you do not own this place" });
        }
        const result = await MenuItem.deleteOne({ _id: req.params.id });
        res.send({ statuscode: result.deletedCount > 0 ? 1 : 0 });
    } catch (err) {
        res.status(500).send({ statuscode: 0, message: err.message });
    }
});

router.put("/api/menu/:id/toggle", authenticateToken, requireRole("Owner", "Admin"), async (req, res) => {
    try {
        const item = await MenuItem.findById(req.params.id);
        if (!item) return res.status(404).send({ statuscode: 0, message: "Item not found" });
        const allowed = await canManagePlace(req, item.PlaceID);
        if (!allowed) {
            return res.status(403).send({ statuscode: 0, message: "Forbidden: you do not own this place" });
        }
        item.InStock = !item.InStock;
        await item.save();
        res.send({ statuscode: 1, inStock: item.InStock });
    } catch (err) {
        res.status(500).send({ statuscode: 0, message: err.message });
    }
});

module.exports = router;
