const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    password: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ["teacher", "student"],
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    class: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true }
);

// userId already has a unique index from `unique: true` above.
// Compound index speeds up role-filtered lookups (e.g. listing all students).
userSchema.index({ userId: 1, role: 1 });

module.exports = mongoose.model("User", userSchema);
