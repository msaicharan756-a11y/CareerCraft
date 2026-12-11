const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../config/db");
const router = express.Router();

router.post("/register", async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name?.trim() || !email?.trim() || !password || password.length < 6) {
      return res.status(400).json({ message: "Enter your name, a valid email and a password of at least 6 characters." });
    }
    const normalizedEmail = email.trim().toLowerCase();
    const [existing] = await db.execute("SELECT id FROM users WHERE email = ?", [normalizedEmail]);
    if (existing.length) return res.status(409).json({ message: "An account with this email already exists." });

    const hash = await bcrypt.hash(password, 12);
    const [result] = await db.execute(
      "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
      [name.trim(), normalizedEmail, hash]
    );
    const user = { id: result.insertId, name: name.trim(), email: normalizedEmail };
    const token = jwt.sign(user, process.env.JWT_SECRET, { expiresIn: "7d" });
    res.status(201).json({ token, user });
  } catch (error) { next(error); }
});

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: "Email and password are required." });
    const [rows] = await db.execute("SELECT * FROM users WHERE email = ?", [email.trim().toLowerCase()]);
    if (!rows.length || !(await bcrypt.compare(password, rows[0].password_hash))) {
      return res.status(401).json({ message: "Incorrect email or password." });
    }
    const row = rows[0];
    const user = { id: row.id, name: row.name, email: row.email };
    const token = jwt.sign(user, process.env.JWT_SECRET, { expiresIn: "7d" });
    res.json({ token, user });
  } catch (error) { next(error); }
});

module.exports = router;
