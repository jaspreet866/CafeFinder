const express = require("express");
const Place = require("../models/Place");
const Reservation = require("../models/Reservation");
const Review = require("../models/Review");
const HotelBooking = require("../models/HotelBooking");
const Notification = require("../models/Notification");
const { authenticateToken, requireRole, isSelfOrAdmin } = require("../middleware/auth");

const router = express.Router();

const getOwnerPlaces = async (ownerId, ownerEmail) => {
    return Place.find({
        $or: [
            { OwnerId: ownerId },
            { OwnerEmail: { $exists: true, $eq: ownerEmail, $ne: "" } }
        ]
    });
};

router.get("/api/owner/reservations/:ownerId", authenticateToken, requireRole("Owner", "Admin"), async (req, res) => {
    try {
        const ownerId = req.params.ownerId;
        if (!isSelfOrAdmin(req, ownerId)) {
            return res.status(403).send({ statuscode: 0, message: "Forbidden" });
        }
        const ownerEmail = req.query.email || "";
        const places = await getOwnerPlaces(ownerId, ownerEmail);
        const placeIds = places.map((p) => p._id.toString());
        const placeNames = places.map((p) => p.Placename);

        const reservations = await Reservation.find({
            $or: [
                { OwnerId: ownerId },
                { OwnerEmail: { $exists: true, $eq: ownerEmail, $ne: "" } },
                { PlaceID: { $in: placeIds } },
                { Placename: { $in: placeNames } }
            ]
        }).sort({ _id: -1 });

        res.send({ statuscode: 1, data: reservations || [] });
    } catch (err) {
        res.status(500).send({ statuscode: 0, message: err.message });
    }
});

router.get("/api/owner/reviews/:ownerId", authenticateToken, requireRole("Owner", "Admin"), async (req, res) => {
    try {
        const ownerId = req.params.ownerId;
        if (!isSelfOrAdmin(req, ownerId)) {
            return res.status(403).send({ statuscode: 0, message: "Forbidden" });
        }
        const ownerEmail = req.query.email || "";
        const places = await getOwnerPlaces(ownerId, ownerEmail);
        const placeIds = places.map((p) => p._id.toString());

        const reviews = await Review.find({ ID: { $in: placeIds } }).sort({ _id: -1 });
        res.send({ statuscode: 1, data: reviews || [] });
    } catch (err) {
        res.status(500).send({ statuscode: 0, message: err.message });
    }
});

router.get("/api/owner/hotel-bookings/:ownerId", authenticateToken, requireRole("Owner", "Admin"), async (req, res) => {
    try {
        const ownerId = req.params.ownerId;
        if (!isSelfOrAdmin(req, ownerId)) {
            return res.status(403).send({ statuscode: 0, message: "Forbidden" });
        }
        const ownerEmail = req.query.email || "";
        const places = await getOwnerPlaces(ownerId, ownerEmail);
        const placeIds = places.map((p) => p._id.toString());
        const placeNames = places.map((p) => p.Placename);

        const bookings = await HotelBooking.find({
            $or: [
                { OwnerId: ownerId },
                { OwnerEmail: { $exists: true, $eq: ownerEmail, $ne: "" } },
                { PlaceID: { $in: placeIds } },
                { Placename: { $in: placeNames } }
            ]
        }).sort({ _id: -1 });

        res.send({ statuscode: 1, data: bookings || [] });
    } catch (err) {
        res.status(500).send({ statuscode: 0, message: err.message });
    }
});

router.get("/api/owner/pending-count/:ownerId", authenticateToken, requireRole("Owner", "Admin"), async (req, res) => {
    try {
        const ownerId = req.params.ownerId;
        if (!isSelfOrAdmin(req, ownerId)) {
            return res.status(403).send({ statuscode: 0, message: "Forbidden" });
        }
        const ownerEmail = req.query.email || "";
        const places = await getOwnerPlaces(ownerId, ownerEmail);
        const placeIds = places.map((p) => p._id.toString());
        const placeNames = places.map((p) => p.Placename);

        const pendingStatusFilter = {
            $or: [
                { Status: "Pending" },
                { Status: { $exists: false } },
                { Status: null },
                { Status: "" }
            ]
        };
        const ownerScopeFilter = {
            $or: [
                { OwnerId: ownerId },
                { OwnerEmail: { $exists: true, $eq: ownerEmail, $ne: "" } },
                { PlaceID: { $in: placeIds } },
                { Placename: { $in: placeNames } }
            ]
        };

        const notifFilter = {
            IsRead: false,
            $or: [
                { OwnerId: String(ownerId) },
                ...(ownerEmail ? [{ OwnerEmail: ownerEmail }] : [])
            ]
        };

        const [pendingTables, pendingRooms, unreadNotifications] = await Promise.all([
            Reservation.countDocuments({ $and: [pendingStatusFilter, ownerScopeFilter] }),
            HotelBooking.countDocuments({ $and: [pendingStatusFilter, ownerScopeFilter] }),
            Notification.countDocuments(notifFilter)
        ]);

        res.send({
            statuscode: 1,
            pendingCount: pendingTables + pendingRooms + unreadNotifications,
            pendingTables,
            pendingRooms,
            unreadNotifications
        });
    } catch (err) {
        res.status(500).send({ statuscode: 0, message: err.message, pendingCount: 0 });
    }
});

module.exports = router;
