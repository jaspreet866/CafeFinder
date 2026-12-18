const express = require("express");
const CoworkingSpace = require("../models/CoworkingSpace");
const { authenticateToken } = require("../middleware/auth");

const router = express.Router();

router.post("/api/cowork", authenticateToken, async (req, res) => {
    const result = new CoworkingSpace({
        Name: req.body.name,
        Email: req.body.email,
        Phone: req.body.phone,
        SpaceType: req.body.type
    });
    const response = await result.save();
    if (response) {
        res.send({ statuscode: 1 });
    } else {
        res.send({ statuscode: 0 });
    }
});

module.exports = router;
