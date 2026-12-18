const mongoose = require("mongoose");

const menuItemSchema = new mongoose.Schema({
    PlaceID: { type: String, required: true },
    Name: { type: String, required: true },
    Category: { type: String, default: "Beverage" },
    Price: { type: Number, required: true },
    Description: { type: String, default: "" },
    IsVeg: { type: Boolean, default: true },
    InStock: { type: Boolean, default: true },
    Image: { type: String, default: "" }
});

module.exports = mongoose.model("MenuItems", menuItemSchema);
