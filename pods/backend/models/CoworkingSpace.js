const mongoose = require("mongoose");

const coworkingSchema = mongoose.Schema({
    Name: String,
    Email: String,
    Phone: String,
    SpaceType: String
});

module.exports = mongoose.model("CoworkingSpaces", coworkingSchema);
