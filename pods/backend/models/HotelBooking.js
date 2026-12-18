const mongoose = require("mongoose");

const hotelBookingSchema = mongoose.Schema({
    Name: String,
    Email: String,
    Phone: String,
    RoomType: String,
    Rooms: { type: Number, default: 1 },
    CheckIn: String,
    CheckOut: String,
    PlaceID: String,
    Placename: String,
    OwnerId: String,
    OwnerEmail: String,
    UserID: String,
    Status: { type: String, default: "Pending" },
    CreatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("/hotels", hotelBookingSchema);
