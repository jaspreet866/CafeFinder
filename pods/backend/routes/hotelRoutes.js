const express = require("express");
const Place = require("../models/Place");
const HotelBooking = require("../models/HotelBooking");
const { authenticateToken, requireRole, isSelfOrAdmin } = require("../middleware/auth");

const router = express.Router();

router.post("/api/hotel", authenticateToken, async (req, res) => {
    try {
        let ownerId = req.body.ownerId || "";
        let ownerEmail = req.body.ownerEmail || "";
        if (req.body.placeId) {
            const pl = await Place.findById(req.body.placeId).catch(() => null);
            if (pl) {
                ownerId = ownerId || pl.OwnerId || "";
                ownerEmail = ownerEmail || pl.OwnerEmail || "";
            }
        }

        const result = new HotelBooking({
            Name: req.body.name,
            Email: req.body.email,
            Phone: req.body.phone || "",
            RoomType: req.body.type || "Standard Room",
            Rooms: Number(req.body.room) || 1,
            CheckIn: req.body.checkin,
            CheckOut: req.body.checkout,
            PlaceID: req.body.placeId || "",
            Placename: req.body.placename || "Hotel Room",
            UserID: req.body.userId || "",
            OwnerId: ownerId,
            OwnerEmail: ownerEmail,
            Status: "Pending"
        });
        const response = await result.save();
        if (response) {
            res.send({ statuscode: 1, data: response });
        } else {
            res.send({ statuscode: 0 });
        }
    } catch (err) {
        res.status(500).send({ statuscode: 0, message: err.message });
    }
});

router.post("/api/updatehotelstatus", authenticateToken, requireRole("Owner", "Admin"), async (req, res) => {
    try {
        const { id, status } = req.body;
        const result = await HotelBooking.updateOne({ _id: id }, { $set: { Status: status } });
        if (result.modifiedCount > 0) {
            res.send({ statuscode: 1 });
        } else {
            res.send({ statuscode: 0 });
        }
    } catch (err) {
        res.status(500).send({ statuscode: 0, message: err.message });
    }
});

router.delete("/api/cancelhotel/:id", authenticateToken, async (req, res) => {
    try {
        const booking = await HotelBooking.findById(req.params.id);
        if (!booking) return res.send({ statuscode: 0 });
        const canCancel =
            isSelfOrAdmin(req, booking.UserID) ||
            (req.user.usrtype === "Owner" &&
                (String(booking.OwnerId) === String(req.user.id) || booking.OwnerEmail === req.user.mail));
        if (!canCancel) {
            return res.status(403).send({ statuscode: 0, message: "Forbidden" });
        }
        const result = await HotelBooking.deleteOne({ _id: req.params.id });
        res.send({ statuscode: result.deletedCount > 0 ? 1 : 0 });
    } catch (err) {
        res.status(500).send({ statuscode: 0, message: err.message });
    }
});

router.get("/api/hotel", authenticateToken, requireRole("Admin"), async (req, res) => {
    try {
        const bookings = await HotelBooking.find().sort({ _id: -1 });
        res.send({ statuscode: 1, data: bookings || [] });
    } catch (err) {
        res.status(500).send({ statuscode: 0, message: err.message });
    }
});

module.exports = router;
