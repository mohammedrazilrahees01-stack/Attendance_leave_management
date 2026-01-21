const express = require("express");
const { requireAuth } = require("../middlewares/auth");
const { db } = require("../db/init");

const router = express.Router();

router.get("/dashboard", requireAuth, (req, res) => {
  const user = req.session.user;

  if (user.role === "student") {
    // Student stats
    const totalDays = db
      .prepare("SELECT COUNT(*) AS c FROM attendance WHERE student_id = ?")
      .get(user.id).c;

    const presentDays = db
      .prepare("SELECT COUNT(*) AS c FROM attendance WHERE student_id = ? AND status = 'Present'")
      .get(user.id).c;

    const leavesCount = db
      .prepare("SELECT COUNT(*) AS c FROM leaves WHERE student_id = ?")
      .get(user.id).c;

    return res.render("dashboard_student", {
      totalDays,
      presentDays,
      leavesCount
    });
  }

  // Teacher dashboard
  const studentCount = db
    .prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'student'")
    .get().c;

  const today = new Date().toISOString().slice(0, 10);

  const todayMarked = db
    .prepare("SELECT COUNT(*) AS c FROM attendance WHERE date = ?")
    .get(today).c;

  const pendingLeaves = db
    .prepare("SELECT COUNT(*) AS c FROM leaves WHERE status = 'Pending'")
    .get().c;

  return res.render("dashboard_teacher", {
    studentCount,
    today,
    todayMarked,
    pendingLeaves
  });
});

module.exports = router;
