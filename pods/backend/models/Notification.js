const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema({
    OwnerId: { type: String, default: "" },
    OwnerEmail: { type: String, default: "" },
    SenderId: { type: String, default: "" },
    SenderEmail: { type: String, default: "" },
    Title: { type: String, required: true },
    Message: { type: String, required: true },
    Type: { type: String, enum: ["info", "reminder", "urgent"], default: "info" },
    BookingType: { type: String, default: "" },
    BookingId: { type: String, default: "" },
    PlaceName: { type: String, default: "" },
    IsRead: { type: Boolean, default: false },
    CreatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Notifications", notificationSchema);
