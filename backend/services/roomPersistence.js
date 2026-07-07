/**
 * Room Persistence Service
 * 
 * Handles saving and loading Yjs document state to/from MongoDB.
 * 
 * How it works:
 *   - When a user joins a room, we load the saved Yjs state from MongoDB
 *     and apply it to the in-memory Yjs document.
 *   - When users edit, we debounce saves (wait 2 seconds after the last
 *     change before writing to the database).
 *   - When all users leave a room, we do a final save.
 */

import * as Y from "yjs"
import Room from "../models/Room.js"

// Track debounce timers per room so we can clear them
const saveTimers = new Map()

/**
 * Load saved Yjs state from MongoDB into a Yjs document.
 * Called when the first user connects to a room.
 */
async function loadRoom(roomId, ydoc) {
  try {
    const room = await Room.findOne({ roomId })
    if (room && room.yjsState) {
      Y.applyUpdate(ydoc, new Uint8Array(room.yjsState))
      console.log(`📂 Loaded saved state for room: ${roomId}`)
    } else {
      console.log(`🆕 New room (no saved state): ${roomId}`)
    }
  } catch (err) {
    console.error(`❌ Failed to load room ${roomId}:`, err.message)
  }
}

/**
 * Save the current Yjs document state to MongoDB.
 */
async function saveRoom(roomId, ydoc) {
  try {
    const state = Y.encodeStateAsUpdate(ydoc)
    await Room.findOneAndUpdate(
      { roomId },
      {
        yjsState: Buffer.from(state),
        lastActive: new Date(),
      },
      { upsert: true } // create the document if it doesn't exist
    )
    console.log(`💾 Saved room: ${roomId}`)
  } catch (err) {
    console.error(`❌ Failed to save room ${roomId}:`, err.message)
  }
}

/**
 * Debounced save — waits 2 seconds after the last change before saving.
 * This prevents hammering MongoDB on every keystroke.
 */
function debouncedSave(roomId, ydoc) {
  // Clear any existing timer for this room
  if (saveTimers.has(roomId)) {
    clearTimeout(saveTimers.get(roomId))
  }

  // Set a new timer
  const timer = setTimeout(() => {
    saveRoom(roomId, ydoc)
    saveTimers.delete(roomId)
  }, 2000)

  saveTimers.set(roomId, timer)
}

export { loadRoom, saveRoom, debouncedSave }
