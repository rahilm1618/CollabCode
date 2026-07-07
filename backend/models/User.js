import mongoose from "mongoose"
import bcrypt from "bcryptjs"

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  password: {
    type: String,
    required: true,
    minlength: 6,
  },
  name: {
    type: String,
    required: true,
    trim: true,
  },
  // Array of room IDs this user has created or joined
  rooms: [{
    type: String,
  }],
  createdAt: {
    type: Date,
    default: Date.now,
  },
})

// Hash password before saving to database
// This runs automatically every time a user document is saved
userSchema.pre("save", async function () {
  // Only hash if the password field was modified (not on every save)
  if (!this.isModified("password")) return
  this.password = await bcrypt.hash(this.password, 12)
})

// Method to compare a plain-text password with the stored hash
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password)
}

const User = mongoose.model("User", userSchema)

export default User
