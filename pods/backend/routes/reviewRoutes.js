const express = require("express");
const Review = require("../models/Review");
const Place = require("../models/Place");
const { upload } = require("../config/cloudinary");
const { authenticateToken, requireRole, isSelfOrAdmin } = require("../middleware/auth");

const router = express.Router();

router.post("/api/review", authenticateToken, upload.array("images", 5), async (req, res) => {
    try {
        const uploadedImages = req.files && req.files.length > 0 ? req.files.map((file) => file.path) : [];
        const result = new Review({
            Date: new Date().toISOString(),
            ID: req.body.prr,
            Name: req.body.user,
            Email: req.body.usermail,
            Msg: req.body.msg,
            Rating: Number(req.body.rating2) || 5,
            UserID: String(req.user.id),
            Images: uploadedImages,
            Likes: 0,
            LikedBy: [],
            OwnerReply: null
        });
        const response = await result.save();
        if (response) {
            res.send({ statuscode: 1, data: response });
        } else {
            res.send({ statuscode: 0 });
        }
    } catch (err) {
        console.error("Review save error:", err);
        res.status(500).send({ statuscode: 0, message: err.message });
    }
});

router.get("/api/getreview/:id", async (req, res) => {
    const result = await Review.find({ ID: req.params.id }).sort({ _id: -1 });
    if (result) {
        res.send({ statuscode: 1, data: result });
    } else {
        res.send({ statuscode: 0 });
    }
});

router.get("/api/allreviews", authenticateToken, requireRole("Admin"), async (req, res) => {
    const result = await Review.find().sort({ _id: -1 });
    if (result) {
        res.send({ statuscode: 1, data: result });
    } else {
        res.send({ statuscode: 0 });
    }
});

router.get("/api/userreviews/:id", authenticateToken, async (req, res) => {
    const userId = req.params?.id;

    if (!userId || userId === "undefined") {
        return res.send({ statuscode: 1, data: [] });
    }
    if (!isSelfOrAdmin(req, userId)) {
        return res.status(403).send({ statuscode: 0, message: "Forbidden" });
    }

    const result = await Review.find({ UserID: userId }).sort({ _id: -1 });
    if (result) {
        res.send({ statuscode: 1, data: result });
    } else {
        res.send({ statuscode: 0 });
    }
});

router.delete("/api/removereview/:id", authenticateToken, async (req, res) => {
    try {
        const rev = await Review.findById(req.params.id);
        if (!rev) return res.send({ statuscode: 0 });
        if (!isSelfOrAdmin(req, rev.UserID)) {
            return res.status(403).send({ statuscode: 0, message: "Forbidden" });
        }
        const result = await Review.deleteOne({ _id: req.params.id });
        res.send({ statuscode: result.deletedCount > 0 ? 1 : 0 });
    } catch (err) {
        res.status(500).send({ statuscode: 0, message: err.message });
    }
});

router.post("/api/review/:id/like", authenticateToken, async (req, res) => {
    try {
        const rev = await Review.findById(req.params.id);
        if (!rev) return res.status(404).send({ statuscode: 0, message: "Review not found" });

        const likedBy = rev.LikedBy || [];
        const userIdentifier = String(req.user.id);
        const alreadyLiked = likedBy.includes(userIdentifier);

        if (alreadyLiked) {
            rev.LikedBy = likedBy.filter((u) => u !== userIdentifier);
            rev.Likes = Math.max(0, (rev.Likes || 1) - 1);
        } else {
            rev.LikedBy.push(userIdentifier);
            rev.Likes = (rev.Likes || 0) + 1;
        }

        await rev.save();
        res.send({ statuscode: 1, likes: rev.Likes, liked: !alreadyLiked });
    } catch (err) {
        res.status(500).send({ statuscode: 0, message: err.message });
    }
});

router.post("/api/review/:id/reply", authenticateToken, requireRole("Owner", "Admin"), async (req, res) => {
    try {
        const { reply } = req.body;
        const rev = await Review.findById(req.params.id);
        if (!rev) return res.status(404).send({ statuscode: 0, message: "Review not found" });

        if (req.user.usrtype !== "Admin") {
            const pl = rev.ID ? await Place.findById(rev.ID).catch(() => null) : null;
            const isOwner = Boolean(
                pl && (String(pl.OwnerId) === String(req.user.id) || (pl.OwnerEmail && pl.OwnerEmail === req.user.mail))
            );
            if (!isOwner) {
                return res.status(403).send({ statuscode: 0, message: "Forbidden: you do not own this place" });
            }
        }

        rev.OwnerReply = {
            text: reply,
            replyDate: new Date().toISOString()
        };
        await rev.save();
        res.send({ statuscode: 1, data: rev });
    } catch (err) {
        res.status(500).send({ statuscode: 0, message: err.message });
    }
});

module.exports = router;
