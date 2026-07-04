const express = require("express");
const User = require("../models/User");
const Marks = require("../models/Marks");
const { verifyToken, isStudent } = require("../middleware/auth");

const router = express.Router();

router.use(verifyToken, isStudent);

// GET /api/student/profile
router.get("/profile", async (req, res) => {
  try {
    const student = await User.findById(req.user.id).select("userId name class role");
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }
    res.json({ student });
  } catch (err) {
    console.error("[Student] Profile error:", err.message);
    res.status(500).json({ message: "Server error while fetching profile" });
  }
});

// GET /api/student/marks - paginated, filterable by exam, only own marks
router.get("/marks", async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 100);
    const { exam } = req.query;

    const filter = { student: req.user.id };
    if (exam) filter.examName = { $regex: exam, $options: "i" };

    const [marksList, total] = await Promise.all([
      Marks.find(filter)
        .select("subject marks totalMarks examName createdAt")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Marks.countDocuments(filter),
    ]);

    res.json({
      marks: marksList,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    console.error("[Student] List marks error:", err.message);
    res.status(500).json({ message: "Server error while fetching marks" });
  }
});

module.exports = router;
