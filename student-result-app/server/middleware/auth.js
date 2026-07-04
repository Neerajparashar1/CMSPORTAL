const jwt = require("jsonwebtoken");

function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No token provided" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // { id, userId, role, name }
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

function isTeacher(req, res, next) {
  if (req.user.role !== "teacher") {
    return res.status(403).json({ message: "Access denied: teachers only" });
  }
  next();
}

function isStudent(req, res, next) {
  if (req.user.role !== "student") {
    return res.status(403).json({ message: "Access denied: students only" });
  }
  next();
}

module.exports = { verifyToken, isTeacher, isStudent };
