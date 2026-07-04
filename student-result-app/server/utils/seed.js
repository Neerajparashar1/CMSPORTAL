const bcrypt = require("bcryptjs");
const User = require("../models/User");

// Auto-creates the default teacher account (T001) on server start, if it
// doesn't already exist, so there's always a way to log in on a fresh DB.
async function seedTeacher() {
  try {
    const existing = await User.findOne({ userId: "T001", role: "teacher" });
    if (existing) {
      console.log("[Seed] Teacher T001 already exists, skipping seed");
      return;
    }

    const hashedPassword = await bcrypt.hash("teacher123", 10);

    await User.create({
      userId: "T001",
      password: hashedPassword,
      role: "teacher",
      name: "Default Teacher",
      class: "",
    });

    console.log("[Seed] Teacher T001 created (userId: T001, password: teacher123)");
  } catch (err) {
    console.error("[Seed] Failed to seed teacher:", err.message);
  }
}

module.exports = seedTeacher;
