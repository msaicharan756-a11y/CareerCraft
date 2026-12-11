const express = require("express");
const db = require("../config/db");
const auth = require("../middleware/auth");
const router = express.Router();
router.use(auth);

const fields = ["title", "full_name", "email", "phone", "location", "summary", "education", "experience", "skills", "projects"];
const valuesFrom = (body) => fields.map((field) => body[field] ?? "");

router.get("/", async (req, res, next) => {
  try {
    const [rows] = await db.execute(
      "SELECT id, title, full_name, email, phone, location, summary, education, experience, skills, projects, created_at, updated_at FROM resumes WHERE user_id = ? ORDER BY updated_at DESC",
      [req.user.id]
    );
    res.json(rows);
  } catch (error) { next(error); }
});

router.post("/", async (req, res, next) => {
  try {
    if (!req.body.full_name?.trim() || !req.body.email?.trim()) {
      return res.status(400).json({ message: "Full name and email are required." });
    }
    const sql = `INSERT INTO resumes (user_id, ${fields.join(", ")}) VALUES (?, ${fields.map(() => "?").join(", ")})`;
    const [result] = await db.execute(sql, [req.user.id, ...valuesFrom(req.body)]);
    const [rows] = await db.execute("SELECT * FROM resumes WHERE id = ? AND user_id = ?", [result.insertId, req.user.id]);
    res.status(201).json(rows[0]);
  } catch (error) { next(error); }
});

router.put("/:id", async (req, res, next) => {
  try {
    if (!req.body.full_name?.trim() || !req.body.email?.trim()) {
      return res.status(400).json({ message: "Full name and email are required." });
    }
    const assignments = fields.map((field) => `${field} = ?`).join(", ");
    const [result] = await db.execute(
      `UPDATE resumes SET ${assignments} WHERE id = ? AND user_id = ?`,
      [...valuesFrom(req.body), req.params.id, req.user.id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: "Resume not found." });
    const [rows] = await db.execute("SELECT * FROM resumes WHERE id = ? AND user_id = ?", [req.params.id, req.user.id]);
    res.json(rows[0]);
  } catch (error) { next(error); }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const [result] = await db.execute("DELETE FROM resumes WHERE id = ? AND user_id = ?", [req.params.id, req.user.id]);
    if (!result.affectedRows) return res.status(404).json({ message: "Resume not found." });
    res.json({ message: "Resume deleted." });
  } catch (error) { next(error); }
});

module.exports = router;
