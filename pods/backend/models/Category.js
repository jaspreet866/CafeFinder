const mongoose = require("mongoose");

const categorySchema = mongoose.Schema({
    Type: String,
    Img: String
});

module.exports = mongoose.model("Category", categorySchema);
