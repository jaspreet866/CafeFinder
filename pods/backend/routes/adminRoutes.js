const express = require("express");
const User = require("../models/User");
const Place = require("../models/Place");
const Category = require("../models/Category");
const Reservation = require("../models/Reservation");
const HotelBooking = require("../models/HotelBooking");
const Review = require("../models/Review");
const MenuItem = require("../models/MenuItem");
const CoworkingSpace = require("../models/CoworkingSpace");
const Wishlist = require("../models/Wishlist");
const Notification = require("../models/Notification");
const { authenticateToken, requireRole } = require("../middleware/auth");

const router = express.Router();

const classifyStatus = (rawStatus) => {
    const s = String(rawStatus || "Pending").toLowerCase();
    if (s === "confirmed") return "confirmed";
    if (s === "declined" || s === "cancelled" || s === "rejected") return "declined";
    return "pending";
};

router.get("/api/admin/overview", authenticateToken, requireRole("Admin"), async (req, res) => {
    try {
        const [
            users,
            places,
            categories,
            reservations,
            hotelBookings,
            reviews,
            menuItems,
            coworkRequests,
            wishlistsCount,
            notifications
        ] = await Promise.all([
            User.find().select("-Password -ResetToken -ResetTokenExpiry").sort({ _id: -1 }),
            Place.find().sort({ _id: -1 }),
            Category.find(),
            Reservation.find().sort({ _id: -1 }),
            HotelBooking.find().sort({ _id: -1 }),
            Review.find().sort({ _id: -1 }),
            MenuItem.find().sort({ _id: -1 }),
            CoworkingSpace.find().sort({ _id: -1 }),
            Wishlist.countDocuments(),
            Notification.find().sort({ CreatedAt: -1 })
        ]);

        // Build per-owner analytics combining places, bookings, hotel bookings, menus, and reviews
        const ownerUsers = users.filter((u) => u.UserType === "Owner");
        const ownerMap = new Map();

        const getOwnerKey = (id, email) => {
            if (id) return String(id);
            if (email) return `email:${String(email).toLowerCase()}`;
            return "unassigned";
        };

        ownerUsers.forEach((o) => {
            ownerMap.set(String(o._id), {
                _id: String(o._id),
                Name: o.Name || "Owner",
                Email: o.Email || "",
                placesCount: 0,
                places: [],
                tableBookings: { total: 0, pending: 0, confirmed: 0, declined: 0, preOrderRevenue: 0 },
                hotelBookings: { total: 0, pending: 0, confirmed: 0, declined: 0 },
                reviewsCount: 0,
                ratingSum: 0,
                avgRating: 0,
                menuItemsCount: 0,
                outOfStockCount: 0
            });
        });

        const placeToOwnerKey = new Map();
        const placeNameToOwnerKey = new Map();

        places.forEach((p) => {
            const pId = String(p._id);
            let ownerKey = null;

            if (p.OwnerId && ownerMap.has(String(p.OwnerId))) {
                ownerKey = String(p.OwnerId);
            } else if (p.OwnerEmail) {
                const matchByEmail = Array.from(ownerMap.values()).find(
                    (o) => o.Email && o.Email.toLowerCase() === String(p.OwnerEmail).toLowerCase()
                );
                if (matchByEmail) ownerKey = matchByEmail._id;
            }

            if (!ownerKey) {
                ownerKey = getOwnerKey(p.OwnerId, p.OwnerEmail);
                if (!ownerMap.has(ownerKey)) {
                    ownerMap.set(ownerKey, {
                        _id: ownerKey,
                        Name: ownerKey === "unassigned" ? "Unassigned / Admin" : (p.OwnerEmail || "Partner"),
                        Email: p.OwnerEmail || "",
                        placesCount: 0,
                        places: [],
                        tableBookings: { total: 0, pending: 0, confirmed: 0, declined: 0, preOrderRevenue: 0 },
                        hotelBookings: { total: 0, pending: 0, confirmed: 0, declined: 0 },
                        reviewsCount: 0,
                        ratingSum: 0,
                        avgRating: 0,
                        menuItemsCount: 0,
                        outOfStockCount: 0
                    });
                }
            }

            placeToOwnerKey.set(pId, ownerKey);
            if (p.Placename) placeNameToOwnerKey.set(p.Placename, ownerKey);

            const entry = ownerMap.get(ownerKey);
            entry.placesCount += 1;
            entry.places.push({
                _id: pId,
                Placename: p.Placename,
                City: p.City || "Unknown",
                Rating: Number(p.Rating) || 0,
                WiFi: Boolean(p.WiFi),
                Gaming: Boolean(p.Gaming),
                Meeting: Boolean(p.Meeting)
            });
        });

        const resolveBookingOwner = (b) => {
            if (b.OwnerId && ownerMap.has(String(b.OwnerId))) return String(b.OwnerId);
            if (b.PlaceID && placeToOwnerKey.has(String(b.PlaceID))) return placeToOwnerKey.get(String(b.PlaceID));
            if (b.OwnerEmail) {
                const match = Array.from(ownerMap.values()).find(
                    (o) => o.Email && o.Email.toLowerCase() === String(b.OwnerEmail).toLowerCase()
                );
                if (match) return match._id;
            }
            if (b.Placename && placeNameToOwnerKey.has(b.Placename)) {
                return placeNameToOwnerKey.get(b.Placename);
            }
            return null;
        };

        let totalPreOrderRevenue = 0;
        let pendingTables = 0;
        reservations.forEach((r) => {
            const st = classifyStatus(r.Status);
            const rev = Number(r.PreOrderTotal) || 0;
            totalPreOrderRevenue += rev;
            if (st === "pending") pendingTables += 1;

            const ownerKey = resolveBookingOwner(r);
            if (ownerKey && ownerMap.has(ownerKey)) {
                const entry = ownerMap.get(ownerKey);
                entry.tableBookings.total += 1;
                entry.tableBookings[st] += 1;
                entry.tableBookings.preOrderRevenue += rev;
            }
        });

        let pendingHotels = 0;
        hotelBookings.forEach((h) => {
            const st = classifyStatus(h.Status);
            if (st === "pending") pendingHotels += 1;

            const ownerKey = resolveBookingOwner(h);
            if (ownerKey && ownerMap.has(ownerKey)) {
                const entry = ownerMap.get(ownerKey);
                entry.hotelBookings.total += 1;
                entry.hotelBookings[st] += 1;
            }
        });

        let ratingSumAll = 0;
        reviews.forEach((rev) => {
            const score = Number(rev.Rating) || 0;
            ratingSumAll += score;
            const ownerKey = rev.ID ? placeToOwnerKey.get(String(rev.ID)) : null;
            if (ownerKey && ownerMap.has(ownerKey)) {
                const entry = ownerMap.get(ownerKey);
                entry.reviewsCount += 1;
                entry.ratingSum += score;
            }
        });

        menuItems.forEach((item) => {
            const ownerKey = item.PlaceID ? placeToOwnerKey.get(String(item.PlaceID)) : null;
            if (ownerKey && ownerMap.has(ownerKey)) {
                const entry = ownerMap.get(ownerKey);
                entry.menuItemsCount += 1;
                if (item.InStock === false) entry.outOfStockCount += 1;
            }
        });

        const owners = Array.from(ownerMap.values())
            .map(({ ratingSum, ...rest }) => ({
                ...rest,
                avgRating: rest.reviewsCount > 0 ? Number((ratingSum / rest.reviewsCount).toFixed(2)) : 0
            }))
            .sort((a, b) => (b.tableBookings.total + b.hotelBookings.total + b.placesCount) - (a.tableBookings.total + a.hotelBookings.total + a.placesCount));

        const summary = {
            totalUsers: users.length,
            totalOwners: ownerUsers.length,
            totalPlaces: places.length,
            totalCategories: categories.length,
            totalReservations: reservations.length,
            totalHotelBookings: hotelBookings.length,
            totalReviews: reviews.length,
            totalCoworkRequests: coworkRequests.length,
            totalMenuItems: menuItems.length,
            totalWishlists: wishlistsCount,
            totalNotifications: notifications.length,
            unreadNotifications: notifications.filter((n) => !n.IsRead).length,
            totalPreOrderRevenue,
            pendingRequests: pendingTables + pendingHotels,
            pendingTables,
            pendingHotels,
            avgPlatformRating: reviews.length > 0 ? Number((ratingSumAll / reviews.length).toFixed(2)) : 0
        };

        res.send({
            statuscode: 1,
            summary,
            owners,
            users,
            places,
            categories,
            reservations,
            hotelBookings,
            reviews,
            menuItems,
            coworkRequests,
            notifications
        });
    } catch (err) {
        console.error("Admin overview error:", err);
        res.status(500).send({ statuscode: 0, message: err.message });
    }
});

module.exports = router;
