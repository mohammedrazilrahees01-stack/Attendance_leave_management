const express = require("express");
const { requireRole } = require("../middlewares/auth");
const { db } = require("../db/init");

const router = express.Router();

// Student leaves page
router.get("/student", requireRole("student"), (req, res) => {
  const studentId = req.session.user.id;
  const leaves = db
    .prepare("SELECT * FROM leaves WHERE student_id = ? ORDER BY id DESC")
    .all(studentId);

  return res.render("leaves_student", { leaves, error: null });
});

// Student apply leave
router.post("/student", requireRole("student"), (req, res) => {
  const studentId = req.session.user.id;

  const from_date = (req.body.from_date || "").trim();
  const to_date = (req.body.to_date || "").trim();
  const reason = (req.body.reason || "").trim();

  if (!from_date || !to_date || !reason) {
    const leaves = db
      .prepare("SELECT * FROM leaves WHERE student_id = ? ORDER BY id DESC")
      .all(studentId);
    return res.render("leaves_student", { leaves, error: "All fields are required." });
  }

  if (to_date < from_date) {
    const leaves = db
      .prepare("SELECT * FROM leaves WHERE student_id = ? ORDER BY id DESC")
      .all(studentId);
    return res.render("leaves_student", { leaves, error: "To-date cannot be before From-date." });
  }

  db.prepare(
    `INSERT INTO leaves (student_id, from_date, to_date, reason)
     VALUES (?, ?, ?, ?)`
  ).run(studentId, from_date, to_date, reason);

  return res.redirect("/leaves/student");
});

// Teacher leaves management
router.get("/teacher", requireRole("teacher"), (req, res) => {
  const leaves = db
    .prepare(`
      SELECT l.*, u.full_name, u.email
      FROM leaves l
      JOIN users u ON u.id = l.student_id
      ORDER BY l.id DESC
    `)
    .all();

  return res.render("leaves_teacher", { leaves, error: null });
});

// Approve/Reject leave
router.post("/teacher/:id", requireRole("teacher"), (req, res) => {
  const id = Number(req.params.id);
  const action = req.body.action;
  const teacher_note = (req.body.teacher_note || "").trim();

  if (!["Approved", "Rejected"].includes(action)) {
    return res.redirect("/leaves/teacher");
  }

  db.prepare(
    `UPDATE leaves
     SET status = ?, teacher_note = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(action, teacher_note, id);

  return res.redirect("/leaves/teacher");
});

module.exports = router;
