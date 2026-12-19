const express = require("express");
const Notification = require("../models/Notification");
const Place = require("../models/Place");
const Reservation = require("../models/Reservation");
const HotelBooking = require("../models/HotelBooking");
const User = require("../models/User");
const { authenticateToken, requireRole } = require("../middleware/auth");

const router = express.Router();

// Admin: send a notification to an owner (optionally linked to a booking)
router.post("/api/admin/notifications", authenticateToken, requireRole("Admin"), async (req, res) => {
    try {
        let ownerId = req.body.ownerId ? String(req.body.ownerId).trim() : "";
        let ownerEmail = req.body.ownerEmail ? String(req.body.ownerEmail).trim() : "";
        let placeName = req.body.placeName ? String(req.body.placeName).trim() : "";
        const bookingType = req.body.bookingType ? String(req.body.bookingType).trim() : "";
        const bookingId = req.body.bookingId ? String(req.body.bookingId).trim() : "";
        const title = req.body.title ? String(req.body.title).trim() : "";
        const message = req.body.message ? String(req.body.message).trim() : "";
        const rawType = String(req.body.type || "info").toLowerCase();
        const type = ["info", "reminder", "urgent"].includes(rawType) ? rawType : "info";

        if (!title || !message) {
            return res.status(400).send({ statuscode: 0, message: "Title and message are required" });
        }

        // Resolve owner automatically from booking or place if not supplied
        if ((!ownerId && !ownerEmail) && bookingId) {
            const booking = bookingType === "hotel"
                ? await HotelBooking.findById(bookingId).catch(() => null)
                : await Reservation.findById(bookingId).catch(() => null);

            if (booking) {
                ownerId = ownerId || booking.OwnerId || "";
                ownerEmail = ownerEmail || booking.OwnerEmail || "";
                placeName = placeName || booking.Placename || "";

                if (!ownerId && !ownerEmail && booking.PlaceID) {
                    const pl = await Place.findById(booking.PlaceID).catch(() => null);
                    if (pl) {
                        ownerId = pl.OwnerId || "";
                        ownerEmail = pl.OwnerEmail || "";
                        placeName = placeName || pl.Placename || "";
                    }
                }
            }
        }

        if (ownerId && !ownerEmail) {
            const ownerUser = await User.findById(ownerId).select("Email").catch(() => null);
            if (ownerUser) ownerEmail = ownerUser.Email || "";
        }

        if (!ownerId && ownerEmail) {
            const escaped = ownerEmail.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");
            const ownerUser = await User.findOne({ Email: { $regex: new RegExp(`^${escaped}$`, "i") } }).select("_id");
            if (ownerUser) ownerId = String(ownerUser._id);
        }

        if (!ownerId && !ownerEmail) {
            return res.status(400).send({ statuscode: 0, message: "No owner found for this notification" });
        }

        const notif = new Notification({
            OwnerId: ownerId,
            OwnerEmail: ownerEmail,
            SenderId: String(req.user.id),
            SenderEmail: req.user.mail || "",
            Title: title,
            Message: message,
            Type: type,
            BookingType: bookingType,
            BookingId: bookingId,
            PlaceName: placeName,
            IsRead: false
        });

        const saved = await notif.save();
        res.send({ statuscode: 1, data: saved });
    } catch (err) {
        console.error("Create notification error:", err);
        res.status(500).send({ statuscode: 0, message: err.message });
    }
});

// Admin: view all sent notifications
router.get("/api/admin/notifications", authenticateToken, requireRole("Admin"), async (req, res) => {
    try {
        const list = await Notification.find().sort({ CreatedAt: -1 });
        res.send({ statuscode: 1, data: list || [] });
    } catch (err) {
        res.status(500).send({ statuscode: 0, message: err.message });
    }
});

// Admin: delete a sent notification
router.delete("/api/admin/notifications/:id", authenticateToken, requireRole("Admin"), async (req, res) => {
    try {
        const result = await Notification.deleteOne({ _id: req.params.id });
        res.send({ statuscode: result.deletedCount > 0 ? 1 : 0 });
    } catch (err) {
        res.status(500).send({ statuscode: 0, message: err.message });
    }
});

// Owner: fetch their notifications
router.get("/api/owner/notifications/:ownerId", authenticateToken, requireRole("Owner"), async (req, res) => {
    try {
        const ownerId = req.params.ownerId;
        if (String(req.user.id) !== String(ownerId)) {
            return res.status(403).send({ statuscode: 0, message: "Forbidden" });
        }
        const ownerEmail = req.user.mail || req.query.email || "";
        const filter = {
            $or: [
                { OwnerId: String(ownerId) },
                ...(ownerEmail ? [{ OwnerEmail: ownerEmail }] : [])
            ]
        };

        const list = await Notification.find(filter).sort({ CreatedAt: -1 });
        const unreadCount = list.filter((n) => !n.IsRead).length;
        res.send({ statuscode: 1, data: list, unreadCount });
    } catch (err) {
        res.status(500).send({ statuscode: 0, message: err.message });
    }
});

// Owner: mark all notifications read
router.put("/api/owner/notifications/read-all", authenticateToken, requireRole("Owner"), async (req, res) => {
    try {
        const ownerId = String(req.user.id);
        const ownerEmail = req.user.mail || "";
        const filter = {
            IsRead: false,
            $or: [
                { OwnerId: ownerId },
                ...(ownerEmail ? [{ OwnerEmail: ownerEmail }] : [])
            ]
        };
        await Notification.updateMany(filter, { $set: { IsRead: true } });
        res.send({ statuscode: 1 });
    } catch (err) {
        res.status(500).send({ statuscode: 0, message: err.message });
    }
});

// Owner: mark one notification read
router.put("/api/owner/notifications/:id/read", authenticateToken, requireRole("Owner"), async (req, res) => {
    try {
        const notif = await Notification.findById(req.params.id);
        if (!notif) return res.status(404).send({ statuscode: 0, message: "Notification not found" });

        const isOwner =
            String(notif.OwnerId) === String(req.user.id) ||
            (notif.OwnerEmail && notif.OwnerEmail === req.user.mail);
        if (!isOwner) {
            return res.status(403).send({ statuscode: 0, message: "Forbidden" });
        }

        notif.IsRead = true;
        await notif.save();
        res.send({ statuscode: 1, data: notif });
    } catch (err) {
        res.status(500).send({ statuscode: 0, message: err.message });
    }
});

module.exports = router;
