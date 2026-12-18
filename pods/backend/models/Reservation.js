const mongoose = require("mongoose");

const reservationSchema = mongoose.Schema({
    Name: String,
    Email: String,
    Guests: Number,
    Date: String,
    Phone: Number,
    UserID: String,
    PlaceID: String,
    Placename: String,
    TimeSlot: String,
    Status: { type: String, default: "Pending" },
    PreOrderItems: [{
        name: String,
        price: Number,
        qty: Number
    }],
    PreOrderTotal: { type: Number, default: 0 },
    OwnerId: String,
    OwnerEmail: String,
    CreatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Reservations", reservationSchema);
