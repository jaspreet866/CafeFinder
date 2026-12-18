const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema({
    Date: String,
    ID: String,
    Name: String,
    Email: String,
    Msg: String,
    Rating: Number,
    UserID: String,
    Images: [String],
    Likes: { type: Number, default: 0 },
    LikedBy: [String],
    OwnerReply: {
        text: String,
        replyDate: String
    }
});

module.exports = mongoose.model("Reviews", reviewSchema);
