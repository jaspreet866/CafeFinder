const mongoose = require("mongoose");

const userSchema = mongoose.Schema({
    Name: String,
    Email: String,
    Password: String,
    UserType: String,
    ResetToken: String,
    ResetTokenExpiry: Date
});

module.exports = mongoose.model("Users", userSchema);
