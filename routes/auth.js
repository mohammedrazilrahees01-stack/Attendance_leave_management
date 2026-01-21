const express = require("express");
const bcrypt = require("bcryptjs");
const { db } = require("../db/init");

const router = express.Router();

router.get("/", (req, res) => {
  if (req.session.user) return res.redirect("/dashboard");
  return res.redirect("/login");
});

router.get("/register", (req, res) => {
  return res.render("register", { error: null });
});

router.post("/register", (req, res) => {
  const full_name = (req.body.full_name || "").trim();
  const email = (req.body.email || "").trim().toLowerCase();
  const password = req.body.password || "";
  const role = req.body.role;

  if (!full_name || !email || !password || !role) {
    return res.render("register", { error: "All fields are required." });
  }

  if (!["student", "teacher"].includes(role)) {
    return res.render("register", { error: "Invalid role selected." });
  }

  const exists = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
  if (exists) return res.render("register", { error: "Email already registered. Please login." });

  const password_hash = bcrypt.hashSync(password, 10);

  const result = db
    .prepare("INSERT INTO users (full_name, email, password_hash, role) VALUES (?, ?, ?, ?)")
    .run(full_name, email, password_hash, role);

  req.session.user = {
    id: result.lastInsertRowid,
    full_name,
    email,
    role
  };

  return res.redirect("/dashboard");
});

router.get("/login", (req, res) => {
  return res.render("login", { error: null });
});

router.post("/login", (req, res) => {
  const email = (req.body.email || "").trim().toLowerCase();
  const password = req.body.password || "";

  if (!email || !password) {
    return res.render("login", { error: "Email and password are required." });
  }

  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
  if (!user) return res.render("login", { error: "Invalid email or password." });

  const ok = bcrypt.compareSync(password, user.password_hash);
  if (!ok) return res.render("login", { error: "Invalid email or password." });

  req.session.user = {
    id: user.id,
    full_name: user.full_name,
    email: user.email,
    role: user.role
  };

  return res.redirect("/dashboard");
});

router.post("/logout", (req, res) => {
  req.session.destroy(() => res.redirect("/login"));
});

module.exports = router;
