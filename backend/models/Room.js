import mongoose from "mongoose"

const roomSchema = new mongoose.Schema({
  roomId: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  name: {
    type: String,
    default: "Untitled Room",
  },
  language: {
    type: String,
    default: "javascript",
  },
  createdBy: {
    type: String,
    default: null,
  },
  // Yjs document state — stored as raw binary (Uint8Array)
  // This is the CRDT state that gets loaded when someone rejoins a room
  yjsState: {
    type: Buffer,
    default: null,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  lastActive: {
    type: Date,
    default: Date.now,
  },
})

const Room = mongoose.model("Room", roomSchema)

export default Room
