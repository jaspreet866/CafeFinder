const express = require("express");
const Place = require("../models/Place");
const Reservation = require("../models/Reservation");
const { authenticateToken, requireRole, isSelfOrAdmin } = require("../middleware/auth");

const router = express.Router();

router.post("/api/reservation", authenticateToken, async (req, res) => {
    try {
        let parsedPreOrder = [];
        if (req.body.preOrderItems) {
            parsedPreOrder =
                typeof req.body.preOrderItems === "string"
                    ? JSON.parse(req.body.preOrderItems)
                    : req.body.preOrderItems;
        }

        let ownerId = req.body.ownerId || "";
        let ownerEmail = req.body.ownerEmail || "";
        if (req.body.placeId) {
            const pl = await Place.findById(req.body.placeId).catch(() => null);
            if (pl) {
                ownerId = ownerId || pl.OwnerId || "";
                ownerEmail = ownerEmail || pl.OwnerEmail || "";
            }
        }

        const result = new Reservation({
            Name: req.body.name,
            Email: req.body.email,
            Guests: Number(req.body.guest) || 1,
            Date: req.body.date,
            Phone: Number(req.body.phone) || 0,
            UserID: String(req.user.id),
            PlaceID: req.body.placeId || "",
            Placename: req.body.placename || req.body.placeName || "General Table",
            TimeSlot: req.body.timeSlot || "12:00 PM - 02:00 PM",
            Status: "Pending",
            PreOrderItems: parsedPreOrder,
            PreOrderTotal: Number(req.body.preOrderTotal || 0),
            OwnerId: ownerId,
            OwnerEmail: ownerEmail
        });
        const response = await result.save();
        if (response) {
            res.send({ statuscode: 1, data: response });
        } else {
            res.send({ statuscode: 0 });
        }
    } catch (err) {
        console.error("Reservation error:", err);
        res.status(500).send({ statuscode: 0, message: err.message });
    }
});

router.get("/api/reservations", authenticateToken, requireRole("Admin"), async (req, res) => {
    const result = await Reservation.find().sort({ _id: -1 });
    if (result) {
        res.send({ statuscode: 1, data: result });
    } else {
        res.send({ statuscode: 0 });
    }
});

router.get("/api/userreservations/:id", authenticateToken, async (req, res) => {
    const userId = req.params?.id;

    if (!userId || userId === "undefined") {
        return res.send({ statuscode: 1, data: [] });
    }
    if (!isSelfOrAdmin(req, userId)) {
        return res.status(403).send({ statuscode: 0, message: "Forbidden" });
    }

    const result = await Reservation.find({ UserID: userId }).sort({ _id: -1 });
    if (result) {
        res.send({ statuscode: 1, data: result });
    } else {
        res.send({ statuscode: 0 });
    }
});

router.delete("/api/cancelreservation/:id", authenticateToken, async (req, res) => {
    try {
        const booking = await Reservation.findById(req.params.id);
        if (!booking) return res.send({ statuscode: 0 });
        const canCancel =
            isSelfOrAdmin(req, booking.UserID) ||
            (req.user.usrtype === "Owner" &&
                (String(booking.OwnerId) === String(req.user.id) || booking.OwnerEmail === req.user.mail));
        if (!canCancel) {
            return res.status(403).send({ statuscode: 0, message: "Forbidden" });
        }
        const result = await Reservation.deleteOne({ _id: req.params.id });
        res.send({ statuscode: result.deletedCount > 0 ? 1 : 0 });
    } catch (err) {
        res.status(500).send({ statuscode: 0, message: err.message });
    }
});

router.post("/api/updatereservationstatus", authenticateToken, requireRole("Owner", "Admin"), async (req, res) => {
    try {
        const { id, status } = req.body;
        const booking = await Reservation.findById(id);
        if (!booking) return res.status(404).send({ statuscode: 0, message: "Reservation not found" });

        if (req.user.usrtype !== "Admin") {
            let isOwner =
                String(booking.OwnerId) === String(req.user.id) ||
                (booking.OwnerEmail && booking.OwnerEmail === req.user.mail);
            if (!isOwner && booking.PlaceID) {
                const pl = await Place.findById(booking.PlaceID).catch(() => null);
                isOwner = Boolean(
                    pl && (String(pl.OwnerId) === String(req.user.id) || (pl.OwnerEmail && pl.OwnerEmail === req.user.mail))
                );
            }
            if (!isOwner) {
                return res.status(403).send({ statuscode: 0, message: "Forbidden: you do not own this place" });
            }
        }

        const result = await Reservation.updateOne({ _id: id }, { $set: { Status: status } });
        res.send({ statuscode: result.modifiedCount > 0 ? 1 : 0 });
    } catch (err) {
        res.status(500).send({ statuscode: 0, message: err.message });
    }
});

module.exports = router;
