const mongoose = require("mongoose");

const placeSchema = new mongoose.Schema({
    Placename: String,
    Type: String,
    Rating: Number,
    About: String,
    City: String,
    Image: [String],
    WiFi: Boolean,
    Gaming: Boolean,
    Meeting: Boolean,
    Address: String,
    Location: {
        lat: Number,
        lng: Number
    },
    OwnerId: String,
    OwnerEmail: String
});

module.exports = mongoose.model("Place", placeSchema);
