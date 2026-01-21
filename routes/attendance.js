const express = require("express");
const { requireRole } = require("../middlewares/auth");
const { db } = require("../db/init");

const router = express.Router();

// Student attendance page
router.get("/student", requireRole("student"), (req, res) => {
  const studentId = req.session.user.id;

  const records = db
    .prepare("SELECT * FROM attendance WHERE student_id = ? ORDER BY date DESC")
    .all(studentId);

  const today = new Date().toISOString().slice(0, 10);
  const todayRecord = db
    .prepare("SELECT * FROM attendance WHERE student_id = ? AND date = ?")
    .get(studentId, today);

  return res.render("attendance_student", { records, today, todayRecord, error: null, success: null });
});

// Mark attendance (today only)
router.post("/student/mark", requireRole("student"), (req, res) => {
  const studentId = req.session.user.id;
  const status = req.body.status;
  const today = new Date().toISOString().slice(0, 10);

  if (!["Present", "Absent"].includes(status)) {
    const records = db
      .prepare("SELECT * FROM attendance WHERE student_id = ? ORDER BY date DESC")
      .all(studentId);
    const todayRecord = db
      .prepare("SELECT * FROM attendance WHERE student_id = ? AND date = ?")
      .get(studentId, today);

    return res.render("attendance_student", {
      records,
      today,
      todayRecord,
      error: "Invalid attendance status.",
      success: null
    });
  }

  // Upsert
  const existing = db
    .prepare("SELECT id FROM attendance WHERE student_id = ? AND date = ?")
    .get(studentId, today);

  if (existing) {
    db.prepare("UPDATE attendance SET status = ? WHERE id = ?").run(status, existing.id);
  } else {
    db.prepare("INSERT INTO attendance (student_id, date, status) VALUES (?, ?, ?)")
      .run(studentId, today, status);
  }

  return res.redirect("/attendance/student");
});

// Teacher report
router.get("/teacher", requireRole("teacher"), (req, res) => {
  const today = new Date().toISOString().slice(0, 10);

  const students = db
    .prepare("SELECT id, full_name, email FROM users WHERE role = 'student' ORDER BY full_name ASC")
    .all();

  const records = db
    .prepare(`
      SELECT a.*, u.full_name
      FROM attendance a
      JOIN users u ON u.id = a.student_id
      ORDER BY a.date DESC
      LIMIT 50
    `)
    .all();

  // Today summary
  const todayRecords = db
    .prepare(`
      SELECT u.full_name, a.status
      FROM users u
      LEFT JOIN attendance a ON a.student_id = u.id AND a.date = ?
      WHERE u.role = 'student'
      ORDER BY u.full_name ASC
    `)
    .all(today);

  return res.render("attendance_teacher", { students, records, today, todayRecords });
});

module.exports = router;
