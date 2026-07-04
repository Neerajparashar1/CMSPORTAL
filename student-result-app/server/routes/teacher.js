const express = require("express");
const bcrypt = require("bcryptjs");
const multer = require("multer");
const xlsx = require("xlsx");
const User = require("../models/User");
const Marks = require("../models/Marks");
const { verifyToken, isTeacher } = require("../middleware/auth");

const router = express.Router();

// Excel files are parsed straight from memory buffer, never written to disk.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB cap
});

router.use(verifyToken, isTeacher);

/* ------------------------------------------------------------------ */
/*  STUDENTS                                                          */
/* ------------------------------------------------------------------ */

// POST /api/teacher/students - add a single student
router.post("/students", async (req, res) => {
  try {
    const { userId, password, name, class: studentClass } = req.body;

    if (!userId || !password || !name) {
      return res.status(400).json({ message: "userId, password and name are required" });
    }

    const normalizedUserId = userId.trim().toUpperCase();
    const existing = await User.findOne({ userId: normalizedUserId });
    if (existing) {
      return res.status(409).json({ message: `Student with userId ${normalizedUserId} already exists` });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const student = await User.create({
      userId: normalizedUserId,
      password: hashedPassword,
      name: name.trim(),
      class: studentClass ? studentClass.trim() : "",
      role: "student",
    });

    res.status(201).json({
      message: "Student added successfully",
      student: { id: student._id, userId: student.userId, name: student.name, class: student.class },
    });
  } catch (err) {
    console.error("[Teacher] Add student error:", err.message);
    res.status(500).json({ message: "Server error while adding student" });
  }
});

// POST /api/teacher/students/bulk - Excel upload
// Expected columns: userId, password, name, class
router.post("/students/bulk", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const workbook = xlsx.read(req.file.buffer, { type: "buffer" });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = xlsx.utils.sheet_to_json(sheet, { defval: "" });

    if (rows.length === 0) {
      return res.status(400).json({ message: "Excel file is empty" });
    }

    const existingUsers = await User.find({}, { userId: 1 }).lean();
    const existingIds = new Set(existingUsers.map((u) => u.userId));

    const toInsert = [];
    const skipped = [];
    const seenInFile = new Set();

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2; // account for header row
      const userId = String(row.userId || "").trim().toUpperCase();
      const password = String(row.password || "").trim();
      const name = String(row.name || "").trim();
      const studentClass = String(row.class || "").trim();

      if (!userId || !password || !name) {
        skipped.push({ row: rowNum, reason: "Missing required field(s)" });
        continue;
      }
      if (existingIds.has(userId) || seenInFile.has(userId)) {
        skipped.push({ row: rowNum, userId, reason: "Duplicate userId" });
        continue;
      }

      seenInFile.add(userId);
      const hashedPassword = await bcrypt.hash(password, 10);
      toInsert.push({
        userId,
        password: hashedPassword,
        name,
        class: studentClass,
        role: "student",
      });
    }

    let inserted = [];
    if (toInsert.length > 0) {
      inserted = await User.insertMany(toInsert, { ordered: false });
    }

    res.status(201).json({
      message: `${inserted.length} student(s) added, ${skipped.length} skipped`,
      insertedCount: inserted.length,
      skipped,
    });
  } catch (err) {
    console.error("[Teacher] Bulk student upload error:", err.message);
    res.status(500).json({ message: "Server error while processing Excel file" });
  }
});

// GET /api/teacher/students - paginated list with optional search
router.get("/students", async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 100);
    const search = (req.query.search || "").trim();

    const filter = { role: "student" };
    if (search) {
      filter.$or = [
        { userId: { $regex: search, $options: "i" } },
        { name: { $regex: search, $options: "i" } },
      ];
    }

    const [students, total] = await Promise.all([
      User.find(filter)
        .select("userId name class createdAt")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
    ]);

    res.json({
      students,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    console.error("[Teacher] List students error:", err.message);
    res.status(500).json({ message: "Server error while fetching students" });
  }
});

/* ------------------------------------------------------------------ */
/*  MARKS                                                              */
/* ------------------------------------------------------------------ */

// POST /api/teacher/marks - single marks entry
router.post("/marks", async (req, res) => {
  try {
    const { studentUserId, subject, marks, totalMarks, examName } = req.body;

    if (!studentUserId || !subject || marks === undefined || !totalMarks || !examName) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const student = await User.findOne({
      userId: studentUserId.trim().toUpperCase(),
      role: "student",
    });
    if (!student) {
      return res.status(404).json({ message: `Student ${studentUserId} not found` });
    }

    const marksEntry = await Marks.create({
      student: student._id,
      subject: subject.trim(),
      marks: Number(marks),
      totalMarks: Number(totalMarks),
      examName: examName.trim(),
      uploadedBy: req.user.id,
    });

    res.status(201).json({ message: "Marks added successfully", marksEntry });
  } catch (err) {
    console.error("[Teacher] Add marks error:", err.message);
    res.status(500).json({ message: "Server error while adding marks" });
  }
});

// POST /api/teacher/marks/bulk - Excel upload
// Expected columns: studentUserId, subject, marks, totalMarks, examName
router.post("/marks/bulk", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const workbook = xlsx.read(req.file.buffer, { type: "buffer" });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = xlsx.utils.sheet_to_json(sheet, { defval: "" });

    if (rows.length === 0) {
      return res.status(400).json({ message: "Excel file is empty" });
    }

    // Preload all students into a lookup map to avoid a query per row.
    const students = await User.find({ role: "student" }, { userId: 1 }).lean();
    const studentMap = new Map(students.map((s) => [s.userId, s._id]));

    const toInsert = [];
    const skipped = [];

    rows.forEach((row, i) => {
      const rowNum = i + 2;
      const studentUserId = String(row.studentUserId || "").trim().toUpperCase();
      const subject = String(row.subject || "").trim();
      const examName = String(row.examName || "").trim();
      const marksVal = Number(row.marks);
      const totalMarksVal = Number(row.totalMarks);

      if (!studentUserId || !subject || !examName || isNaN(marksVal) || isNaN(totalMarksVal)) {
        skipped.push({ row: rowNum, reason: "Missing or invalid field(s)" });
        return;
      }

      const studentId = studentMap.get(studentUserId);
      if (!studentId) {
        skipped.push({ row: rowNum, studentUserId, reason: "Student not found" });
        return;
      }

      toInsert.push({
        student: studentId,
        subject,
        marks: marksVal,
        totalMarks: totalMarksVal,
        examName,
        uploadedBy: req.user.id,
      });
    });

    let inserted = [];
    if (toInsert.length > 0) {
      inserted = await Marks.insertMany(toInsert, { ordered: false });
    }

    res.status(201).json({
      message: `${inserted.length} marks record(s) added, ${skipped.length} skipped`,
      insertedCount: inserted.length,
      skipped,
    });
  } catch (err) {
    console.error("[Teacher] Bulk marks upload error:", err.message);
    res.status(500).json({ message: "Server error while processing Excel file" });
  }
});

// GET /api/teacher/marks - paginated, filterable by exam, class, subject
router.get("/marks", async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 100);
    const { exam, subject, class: studentClass } = req.query;

    const filter = {};
    if (exam) filter.examName = { $regex: exam, $options: "i" };
    if (subject) filter.subject = { $regex: subject, $options: "i" };

    if (studentClass) {
      const studentsInClass = await User.find(
        { role: "student", class: { $regex: `^${studentClass}$`, $options: "i" } },
        { _id: 1 }
      ).lean();
      filter.student = { $in: studentsInClass.map((s) => s._id) };
    }

    const [marksList, total] = await Promise.all([
      Marks.find(filter)
        .populate("student", "userId name class")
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
    console.error("[Teacher] List marks error:", err.message);
    res.status(500).json({ message: "Server error while fetching marks" });
  }
});

module.exports = router;
