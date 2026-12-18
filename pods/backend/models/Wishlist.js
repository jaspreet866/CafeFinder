const mongoose = require("mongoose");

const wishlistSchema = mongoose.Schema({
    Placename: String,
    Type: String,
    UserId: String,
    Image: String,
    PlaceID: String,
    Address: String,
    City: String
});

module.exports = mongoose.model("Wishlist", wishlistSchema);
