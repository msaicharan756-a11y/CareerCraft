const express = require("express");
const db = require("../config/db");
const auth = require("../middleware/auth");
const router = express.Router();
router.use(auth);

router.post("/analyze", (req, res) => {
  const text = [req.body.summary, req.body.education, req.body.experience, req.body.skills, req.body.projects].filter(Boolean).join(" ");
  const skills = String(req.body.skills || "").split(/[,;\n]/).map(s => s.trim()).filter(Boolean);
  const suggestions = [];
  if (String(req.body.summary || "").trim().length < 60) suggestions.push("Write a focused professional summary of 2–4 sentences.");
  if (!req.body.experience?.trim()) suggestions.push("Add internships, volunteering, freelance work or relevant academic experience.");
  if (skills.length < 5) suggestions.push("Add at least 5 relevant technical and soft skills.");
  if (!req.body.projects?.trim()) suggestions.push("Include 1–3 projects and explain your contribution and results.");
  if (!/\b(increased|reduced|built|created|improved|managed|developed|designed|led)\b/i.test(text)) {
    suggestions.push("Start bullet points with strong action verbs such as Built, Designed, Improved or Led.");
  }
  if (!/\b(\d+%|\d+\+? users|\d+\+? projects|\d+\+? members)\b/i.test(text)) {
    suggestions.push("Where truthful, add measurable results (numbers, time saved, users or performance improvements).");
  }
  const score = Math.max(35, Math.min(98, 100 - suggestions.length * 11));
  res.json({
    score,
    label: score >= 80 ? "Strong foundation" : score >= 60 ? "Good start" : "Needs improvement",
    suggestions: suggestions.length ? suggestions : ["Your resume has a useful foundation. Tailor it to each job description and proofread carefully."],
    note: "This is a rule-based educational review, not an AI model or a guarantee of ATS performance."
  });
});

router.post("/cover-letter", async (req, res, next) => {
  try {
    const { jobTitle, company, name, skills, experience } = req.body;
    if (!jobTitle?.trim() || !company?.trim()) return res.status(400).json({ message: "Job title and company are required." });
    const letter = `Dear Hiring Manager,\n\nI am writing to express my interest in the ${jobTitle} position at ${company}. I am enthusiastic about the opportunity to contribute, learn and grow with your team.\n\n${experience?.trim() ? `Through my experience in ${experience.trim()}, I have developed practical skills and a thoughtful approach to solving problems.` : "Through my academic work and personal projects, I have developed a strong foundation and a willingness to take on new challenges."} ${skills?.trim() ? `My relevant skills include ${skills.trim()}.` : "I am eager to apply my skills and continue developing professionally."}\n\nI would welcome the opportunity to discuss how my background and motivation align with your needs. Thank you for your time and consideration.\n\nSincerely,\n${name?.trim() || "Your Name"}`;
    await db.execute(
      "INSERT INTO cover_letters (user_id, job_title, company, content) VALUES (?, ?, ?, ?)",
      [req.user.id, jobTitle.trim(), company.trim(), letter]
    );
    res.json({ content: letter, note: "Starter template generated. Personalize it before applying." });
  } catch (error) { next(error); }
});

router.get("/stats", async (req, res, next) => {
  try {
    const [[resumeCount]] = await db.execute("SELECT COUNT(*) AS total FROM resumes WHERE user_id = ?", [req.user.id]);
    const [[letterCount]] = await db.execute("SELECT COUNT(*) AS total FROM cover_letters WHERE user_id = ?", [req.user.id]);
    res.json({ resumes: resumeCount.total, coverLetters: letterCount.total });
  } catch (error) { next(error); }
});

module.exports = router;
