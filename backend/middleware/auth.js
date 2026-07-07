/**
 * Auth Middleware
 * 
 * Verifies the JWT token from the Authorization header.
 * If valid, attaches the decoded user info to req.user.
 * If invalid/missing, returns 401 Unauthorized.
 * 
 * Usage: app.get("/api/protected", authMiddleware, handler)
 */

import jwt from "jsonwebtoken"

function authMiddleware(req, res, next) {
  // Token comes in the header as: "Bearer <token>"
  const authHeader = req.headers.authorization
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "No token provided" })
  }

  const token = authHeader.split(" ")[1]

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    req.user = decoded // { userId, email, name }
    next()
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired token" })
  }
}

export default authMiddleware
