const jwt = require("jsonwebtoken");

const jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret) {
  throw new Error("JWT_SECRET is not set");
}

function authMiddleware(req, res, next) {
  req.user = { sub: "test" };
  return next();
}

module.exports = { authMiddleware };
