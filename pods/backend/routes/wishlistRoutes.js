const express = require("express");
const Wishlist = require("../models/Wishlist");
const { authenticateToken, isSelfOrAdmin } = require("../middleware/auth");

const router = express.Router();

router.post("/api/wishlist", authenticateToken, async (req, res) => {
    const result = new Wishlist({
        Placename: req.body.name,
        Address: req.body.address,
        City: req.body.city,
        Type: req.body.type,
        UserId: String(req.user.id),
        Image: req.body.img,
        PlaceID: req.body.prr
    });
    const response = await result.save();
    if (response) {
        res.send({ statuscode: 1 });
    } else {
        res.send({ statuscode: 0 });
    }
});

router.get("/api/favourite/:id", authenticateToken, async (req, res) => {
    if (!isSelfOrAdmin(req, req.params.id)) {
        return res.status(403).send({ statuscode: 0, message: "Forbidden" });
    }
    const result = await Wishlist.find({ UserId: req.params.id });
    if (result) {
        res.send({ statuscode: 1, data: result });
    } else {
        res.send({ statuscode: 0 });
    }
});

router.delete("/api/wishlist/:id", authenticateToken, async (req, res) => {
    try {
        const item = await Wishlist.findById(req.params.id);
        if (!item) {
            return res.send({ statuscode: 0, message: "Item not found" });
        }
        if (!isSelfOrAdmin(req, item.UserId)) {
            return res.status(403).send({ statuscode: 0, message: "Forbidden" });
        }
        const result = await Wishlist.findByIdAndDelete(req.params.id);
        if (result) {
            res.send({ statuscode: 1, message: "Item removed from wishlist" });
        } else {
            res.send({ statuscode: 0, message: "Item not found" });
        }
    } catch (err) {
        res.status(500).send({ statuscode: 0, message: "Server error" });
    }
});

module.exports = router;
