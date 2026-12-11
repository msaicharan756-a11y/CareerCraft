const express = require("express");
const auth = require("../middleware/auth");
const router = express.Router();
router.use(auth);

const fields = ["title", "full_name", "email", "phone", "location", "summary", "education", "experience", "skills", "projects"];
const valuesFrom = (body) => Object.fromEntries(
  fields.map((field) => [field, typeof body[field] === "string" ? body[field] : ""])
);
const hasRequiredFields = (body) => Boolean(
  typeof body.full_name === "string" && body.full_name.trim() &&
  typeof body.email === "string" && body.email.trim()
);

router.get("/", async (req, res, next) => {
  try {
    const { data, error } = await req.supabase
      .from("resumes")
      .select("id, title, full_name, email, phone, location, summary, education, experience, skills, projects, created_at, updated_at")
      .eq("user_id", req.user.id)
      .order("updated_at", { ascending: false });
    if (error) return next(error);
    res.json(data);
  } catch (error) { next(error); }
});

router.post("/", async (req, res, next) => {
  try {
    if (!hasRequiredFields(req.body)) {
      return res.status(400).json({ message: "Full name and email are required." });
    }
    const resume = valuesFrom(req.body);
    resume.title = resume.title.trim() || "My Resume";
    const { data, error } = await req.supabase
      .from("resumes")
      .insert({ ...resume, user_id: req.user.id })
      .select("*")
      .single();
    if (error) return next(error);
    res.status(201).json(data);
  } catch (error) { next(error); }
});

router.put("/:id", async (req, res, next) => {
  try {
    if (!hasRequiredFields(req.body)) {
      return res.status(400).json({ message: "Full name and email are required." });
    }
    const resume = valuesFrom(req.body);
    resume.title = resume.title.trim() || "My Resume";
    const { data, error } = await req.supabase
      .from("resumes")
      .update(resume)
      .eq("id", req.params.id)
      .eq("user_id", req.user.id)
      .select("*")
      .maybeSingle();
    if (error) return next(error);
    if (!data) return res.status(404).json({ message: "Resume not found." });
    res.json(data);
  } catch (error) { next(error); }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const { data, error } = await req.supabase
      .from("resumes")
      .delete()
      .eq("id", req.params.id)
      .eq("user_id", req.user.id)
      .select("id")
      .maybeSingle();
    if (error) return next(error);
    if (!data) return res.status(404).json({ message: "Resume not found." });
    res.json({ message: "Resume deleted." });
  } catch (error) { next(error); }
});

module.exports = router;
