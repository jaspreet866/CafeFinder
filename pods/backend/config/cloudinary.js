const multer = require("multer");
const cloudinary = require("cloudinary").v2;
const { CloudinaryStorage } = require("multer-storage-cloudinary");

cloudinary.config({
    cloud_name: process.env.Cloud_name,
    api_key: process.env.Api_key,
    api_secret: process.env.Secret_key
});

const myStorage = new CloudinaryStorage({
    cloudinary,
    params: {
        folder: "WorkWave",
        allowed_formats: ["jpg", "png", "jpeg", "webp", "avif"]
    }
});

const upload = multer({ storage: myStorage });

module.exports = { cloudinary, upload };
