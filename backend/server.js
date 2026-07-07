import "dotenv/config"
import express from "express"
import {createServer} from "http"
import {Server} from "socket.io"
import {YSocketIO} from "y-socket.io/dist/server"
import path from "path"
import { fileURLToPath } from "url"
import { rateLimit } from "express-rate-limit"
import { executeCode, getSupportedLanguages } from "./services/codeRunner.js"
import connectDB from "./config/db.js"
import Room from "./models/Room.js"
import User from "./models/User.js"
import { loadRoom, saveRoom, debouncedSave } from "./services/roomPersistence.js"
import authRoutes from "./routes/auth.js"
import authMiddleware from "./middleware/auth.js"

// Rate limit for code execution: max 10 requests per minute per IP
const executeRateLimit = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { stdout: "", stderr: "Rate limit exceeded. Try again in a minute.", exitCode: 1 },
})

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app=express()

app.use(express.json())
app.use(express.static("public"))

const httpServer=createServer(app)

const io=new Server(httpServer, {
  cors: { 
    origin: "*",
    methods: ["GET", "POST"]
  }
})

const ySocketIO=new YSocketIO(io)

// --- Yjs Persistence via y-socket.io's built-in persistence interface ---
// bindState: called when a room is first opened (load from DB)
// writeState: called when all users disconnect from a room (final save)
ySocketIO.persistence = {
  bindState: async (docName, ydoc) => {
    await loadRoom(docName, ydoc)

    // Also save continuously while users are editing (debounced)
    ydoc.on("update", () => {
      debouncedSave(docName, ydoc)
    })
  },
  writeState: async (docName, ydoc) => {
    await saveRoom(docName, ydoc)
  },
}

ySocketIO.initialize()

// --- Health Check ---
app.get("/health",(req,res)=>{
  res.status(200).json({
    message: "Server is healthy",
    success: true
  })
})

// --- Code Execution API ---
app.post("/api/execute", executeRateLimit, async (req, res) => {
  const { language, code, stdin } = req.body

  if (!language || !code) {
    return res.status(400).json({
      stdout: "",
      stderr: "Missing 'language' or 'code' in request body",
      exitCode: 1,
    })
  }

  const result = await executeCode(language, code, stdin || "")
  res.json(result)
})

app.get("/api/languages", (req, res) => {
  res.json(getSupportedLanguages())
})

// --- Auth API ---
app.use("/api/auth", authRoutes)

// --- Room CRUD API (Protected — requires login) ---

// Create a room and link it to the user
app.post("/api/rooms", authMiddleware, async (req, res) => {
  try {
    const { roomId, name, language } = req.body
    const room = await Room.findOneAndUpdate(
      { roomId },
      {
        name: name || "Untitled Room",
        language: language || "javascript",
        lastActive: new Date(),
        createdBy: req.user.userId,
      },
      { upsert: true, returnDocument: "after" }
    )

    // Add room to user's rooms list (if not already there)
    await User.findByIdAndUpdate(req.user.userId, {
      $addToSet: { rooms: roomId },
    })

    res.json(room)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Get room info
app.get("/api/rooms/:roomId", async (req, res) => {
  try {
    const room = await Room.findOne({ roomId: req.params.roomId }).select("-yjsState")
    if (!room) return res.status(404).json({ error: "Room not found" })
    res.json(room)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// List the logged-in user's rooms
app.get("/api/rooms", authMiddleware, async (req, res) => {
  try {
    // Get the user's room IDs
    const user = await User.findById(req.user.userId)
    if (!user) return res.status(404).json({ error: "User not found" })

    const rooms = await Room.find({ roomId: { $in: user.rooms } })
      .select("-yjsState")
      .sort({ lastActive: -1 })
    res.json(rooms)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Delete a room
app.delete("/api/rooms/:roomId", authMiddleware, async (req, res) => {
  try {
    await Room.deleteOne({ roomId: req.params.roomId })
    // Also remove from user's rooms list
    await User.findByIdAndUpdate(req.user.userId, {
      $pull: { rooms: req.params.roomId },
    })
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Catch-all: serve index.html for any route not matched above
// This lets React Router handle client-side routing (e.g. /room/:roomId)
app.get("/{*splat}",(req,res)=>{
  res.sendFile(path.join(__dirname, "public", "index.html"))
})

// --- Start Server ---
async function start() {
  await connectDB()
  httpServer.listen(3000,()=>{
    console.log("Server is running on port 3000")
  })
}

start()