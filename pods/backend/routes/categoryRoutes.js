const express = require("express");
const Category = require("../models/Category");
const { upload } = require("../config/cloudinary");
const { authenticateToken, requireRole } = require("../middleware/auth");

const router = express.Router();

router.post("/api/category", authenticateToken, requireRole("Admin"), upload.single("pic"), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).send({ statuscode: 0, message: "image is required" });
        }
        const result = new Category({
            Type: req.body.category,
            Img: req.file.path
        });
        const response = await result.save();
        if (response) {
            res.send({ statuscode: 1 });
        } else {
            res.send({ statuscode: 0 });
        }
    } catch (error) {
        console.log(error);
        res.status(500).send({ statuscode: 0, message: "category not added" });
    }
});

router.get("/api/getcat", async (req, res) => {
    const result = await Category.find();
    if (result) {
        res.send({ statuscode: 1, data: result });
    } else {
        res.send({ statuscode: 0 });
    }
});

router.delete("/api/removecategory/:id", authenticateToken, requireRole("Admin"), async (req, res) => {
    try {
        const result = await Category.deleteOne({ _id: req.params.id });
        res.send({ statuscode: result.deletedCount > 0 ? 1 : 0 });
    } catch (err) {
        res.status(500).send({ statuscode: 0, message: err.message });
    }
});

module.exports = router;
