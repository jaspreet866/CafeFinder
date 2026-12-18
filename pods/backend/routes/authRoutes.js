const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const User = require("../models/User");
const { isEmailConfigured, sendEmail } = require("../config/mailer");
const { jwtSecret, authenticateToken, requireRole } = require("../middleware/auth");

const router = express.Router();

router.post("/api/register", async (req, res) => {
    try {
        const rawEmail = req.body.email ? String(req.body.email).trim() : "";
        const rawPass = req.body.pass ? String(req.body.pass) : "";
        const rawName = req.body.name ? String(req.body.name).trim() : "";

        if (!rawEmail || !rawPass || !rawName) {
            return res.status(400).send({ statuscode: 0, message: "Name, email, and password are required" });
        }
        if (rawPass.length < 6) {
            return res.status(400).send({ statuscode: 0, message: "Password must be at least 6 characters" });
        }

        const escapedEmail = rawEmail.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");
        const existing = await User.findOne({ Email: { $regex: new RegExp(`^${escapedEmail}$`, "i") } });
        if (existing) {
            return res.status(409).send({ statuscode: 0, message: "An account with this email already exists" });
        }

        const requestedType = req.body.userType || req.body.usertype || "User";
        const safeUserType = requestedType === "Owner" ? "Owner" : "User";

        const hash = bcrypt.hashSync(rawPass, 10);
        const result = new User({
            Name: rawName,
            Email: rawEmail,
            Password: hash,
            UserType: safeUserType
        });
        const response = await result.save();
        if (response) {
            res.send({ statuscode: 1 });
        } else {
            res.send({ statuscode: 0 });
        }
    } catch (err) {
        console.error("Register error:", err);
        res.status(500).send({ statuscode: 0, message: err.message });
    }
});

router.get("/api/getusers", authenticateToken, requireRole("Admin"), async (req, res) => {
    const result = await User.find().select("-Password -ResetToken -ResetTokenExpiry");
    if (result) {
        res.send({ statuscode: 1, data: result });
    } else {
        res.send({ statuscode: 0 });
    }
});

router.delete("/api/removeuser/:id", authenticateToken, requireRole("Admin"), async (req, res) => {
    const result = await User.deleteOne({ _id: req.params.id });
    if (result.deletedCount > 0) {
        res.send({ statuscode: 1 });
    } else {
        res.send({ statuscode: 0 });
    }
});

router.post("/api/login", async (req, res) => {
    try {
        const rawEmail = req.body.email ? String(req.body.email).trim() : "";
        const rawPass = req.body.pass ? String(req.body.pass) : "";

        if (!rawEmail || !rawPass) {
            return res.send({ statuscode: 0, message: "Email and password are required" });
        }

        const escapedEmail = rawEmail.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");
        const result = await User.findOne({
            Email: { $regex: new RegExp(`^${escapedEmail}$`, "i") }
        });

        if (!result || !result.Password) {
            return res.send({ statuscode: 0, message: "Invalid email or password" });
        }

        const passMatches = bcrypt.compareSync(rawPass, result.Password);
        if (passMatches === true) {
            const token = jwt.sign(
                { id: result._id, mail: result.Email, usrtype: result.UserType },
                jwtSecret,
                { expiresIn: "7d" }
            );
            const safeUser = {
                _id: result._id,
                Name: result.Name,
                Email: result.Email,
                UserType: result.UserType
            };
            res.send({ statuscode: 1, data: safeUser, jwtoken: token });
        } else {
            res.send({ statuscode: 0, message: "Invalid email or password" });
        }
    } catch (err) {
        console.error("Login route error:", err);
        res.status(500).send({ statuscode: 0, message: "Error during authentication" });
    }
});

router.post("/api/forgot-password", async (req, res) => {
    try {
        const rawEmail = req.body.email ? String(req.body.email).trim() : "";
        if (!rawEmail) {
            return res.status(400).send({ statuscode: 0, message: "Email is required" });
        }

        const escapedEmail = rawEmail.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");
        const existingUser = await User.findOne({ Email: { $regex: new RegExp(`^${escapedEmail}$`, "i") } });

        if (!existingUser) {
            return res.send({
                statuscode: 1,
                message: "If an account exists for that email, a password reset link has been sent."
            });
        }

        const resetToken = crypto.randomBytes(24).toString("hex");
        existingUser.ResetToken = crypto.createHash("sha256").update(resetToken).digest("hex");
        existingUser.ResetTokenExpiry = new Date(Date.now() + 30 * 60 * 1000);
        await existingUser.save();

        const frontendBase = (process.env.FRONTEND_URL || req.headers.origin || "").replace(/\/$/, "");
        const resetUrl = frontendBase ? `${frontendBase}/forgot-password?token=${resetToken}` : "";

        if (isEmailConfigured()) {
            await sendEmail({
                to: existingUser.Email,
                subject: "WorkWave / CafeFinder — Password Reset",
                text: `Use this token to reset your password (expires in 30 minutes): ${resetToken}${resetUrl ? `\n\nOr open: ${resetUrl}` : ""}`,
                html: `
                    <p>You requested a password reset for your <strong>WorkWave / CafeFinder</strong> account.</p>
                    <p>Your reset token (expires in 30 minutes):</p>
                    <p style="font-size:16px;font-weight:bold;letter-spacing:1px;">${resetToken}</p>
                    ${resetUrl ? `<p><a href="${resetUrl}">Click here to reset your password</a></p>` : ""}
                `
            });

            return res.send({
                statuscode: 1,
                message: "Password reset email sent. Please check your inbox (and spam folder)."
            });
        }

        console.warn("Password reset email skipped: email provider is not configured.");
        if (process.env.NODE_ENV !== "production") {
            return res.send({
                statuscode: 1,
                message: "Email provider is not configured; using dev reset token.",
                resetToken
            });
        }

        return res.status(503).send({
            statuscode: 0,
            message: "Email service is not configured on the server. Set BREVO_API_KEY and BREVO_SENDER_EMAIL (or SMTP_USER/SMTP_PASS) in Render."
        });
    } catch (err) {
        console.error("Forgot password error:", err);
        res.status(500).send({ statuscode: 0, message: "Unable to process password reset request" });
    }
});

router.post("/api/reset-password", async (req, res) => {
    try {
        const token = req.body.token ? String(req.body.token).trim() : "";
        const newPass = req.body.newPassword ? String(req.body.newPassword) : "";

        if (!token || !newPass) {
            return res.status(400).send({ statuscode: 0, message: "Reset token and new password are required" });
        }
        if (newPass.length < 6) {
            return res.status(400).send({ statuscode: 0, message: "Password must be at least 6 characters" });
        }

        const hashedToken = crypto.createHash("sha256").update(token).digest("hex");
        const existingUser = await User.findOne({
            ResetToken: hashedToken,
            ResetTokenExpiry: { $gt: new Date() }
        });

        if (!existingUser) {
            return res.status(400).send({ statuscode: 0, message: "Invalid or expired reset token" });
        }

        existingUser.Password = bcrypt.hashSync(newPass, 10);
        existingUser.ResetToken = undefined;
        existingUser.ResetTokenExpiry = undefined;
        await existingUser.save();

        res.send({ statuscode: 1, message: "Password updated successfully. You can now sign in." });
    } catch (err) {
        console.error("Reset password error:", err);
        res.status(500).send({ statuscode: 0, message: "Unable to reset password" });
    }
});

router.post("/api/change-password", authenticateToken, async (req, res) => {
    try {
        const currentPassword = req.body.currentPassword ? String(req.body.currentPassword) : "";
        const newPassword = req.body.newPassword ? String(req.body.newPassword) : "";

        if (!currentPassword || !newPassword) {
            return res.status(400).send({ statuscode: 0, message: "Current password and new password are required" });
        }
        if (newPassword.length < 6) {
            return res.status(400).send({ statuscode: 0, message: "New password must be at least 6 characters" });
        }

        const existingUser = await User.findById(req.user.id);
        if (!existingUser || !existingUser.Password) {
            return res.status(404).send({ statuscode: 0, message: "Account not found" });
        }

        const matches = bcrypt.compareSync(currentPassword, existingUser.Password);
        if (!matches) {
            return res.status(400).send({ statuscode: 0, message: "Current password is incorrect" });
        }

        existingUser.Password = bcrypt.hashSync(newPassword, 10);
        await existingUser.save();

        res.send({ statuscode: 1, message: "Password changed successfully" });
    } catch (err) {
        console.error("Change password error:", err);
        res.status(500).send({ statuscode: 0, message: "Unable to change password" });
    }
});

module.exports = router;
