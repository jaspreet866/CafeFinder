const crypto = require("crypto");
const jwt = require("jsonwebtoken");

const jwtSecret =
    process.env.JWT_SECRET ||
    crypto
        .createHash("sha256")
        .update(process.env.MONGODB_URI || "dev-only-jwt-secret-change-in-prod")
        .digest("hex");

if (!process.env.JWT_SECRET) {
    console.warn("WARNING: JWT_SECRET is not set. Using fallback secret; set JWT_SECRET in your environment variables.");
}

const authenticateToken = (req, res, next) => {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

    if (!token) {
        return res.status(401).send({ statuscode: 0, message: "Authentication required" });
    }

    try {
        const decoded = jwt.verify(token, jwtSecret);
        req.user = decoded;
        next();
    } catch (err) {
        return res.status(401).send({ statuscode: 0, message: "Invalid or expired token" });
    }
};

const requireRole = (...roles) => (req, res, next) => {
    if (!req.user || !roles.includes(req.user.usrtype)) {
        return res.status(403).send({ statuscode: 0, message: "Forbidden: insufficient permissions" });
    }
    next();
};

const isSelfOrAdmin = (req, targetUserId) => {
    if (!req.user) return false;
    return req.user.usrtype === "Admin" || String(req.user.id) === String(targetUserId);
};

module.exports = {
    jwtSecret,
    authenticateToken,
    requireRole,
    isSelfOrAdmin
};
