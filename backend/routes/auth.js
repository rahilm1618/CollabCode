/**
 * Auth Routes
 * 
 * POST /api/auth/signup  — Create a new account
 * POST /api/auth/login   — Login and get a JWT token
 * GET  /api/auth/me      — Get current user info (requires JWT)
 */

import { Router } from "express"
import jwt from "jsonwebtoken"
import User from "../models/User.js"
import authMiddleware from "../middleware/auth.js"

const router = Router()

// Helper: generate a JWT token
function generateToken(user) {
  return jwt.sign(
    { userId: user._id, email: user.email, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: "7d" } // token valid for 7 days
  )
}

// --- SIGNUP ---
router.post("/signup", async (req, res) => {
  try {
    const { email, password, name } = req.body

    if (!email || !password || !name) {
      return res.status(400).json({ error: "All fields are required" })
    }

    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" })
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email })
    if (existingUser) {
      return res.status(400).json({ error: "Email already registered" })
    }

    // Create the user (password is auto-hashed by the pre-save hook)
    const user = await User.create({ email, password, name })

    // Generate JWT
    const token = generateToken(user)

    res.status(201).json({
      token,
      user: { id: user._id, email: user.email, name: user.name },
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// --- LOGIN ---
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" })
    }

    // Find the user
    const user = await User.findOne({ email })
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password" })
    }

    // Compare password
    const isMatch = await user.comparePassword(password)
    if (!isMatch) {
      return res.status(401).json({ error: "Invalid email or password" })
    }

    // Generate JWT
    const token = generateToken(user)

    res.json({
      token,
      user: { id: user._id, email: user.email, name: user.name },
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// --- GET CURRENT USER ---
router.get("/me", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select("-password")
    if (!user) {
      return res.status(404).json({ error: "User not found" })
    }
    res.json({ id: user._id, email: user.email, name: user.name, rooms: user.rooms })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router
