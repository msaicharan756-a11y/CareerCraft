import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = supabaseUrl && supabasePublishableKey
  ? createClient(supabaseUrl, supabasePublishableKey)
  : null;

const resumeFields = ["title", "full_name", "email", "phone", "location", "summary", "education", "experience", "skills", "projects"];

function getSupabase() {
  if (!supabase) {
    throw new Error("Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in client/.env.");
  }
  return supabase;
}

async function getUserId(client) {
  const { data, error } = await client.auth.getUser();
  if (error) throw new Error(error.message);
  if (!data.user) throw new Error("Please sign in first.");
  return data.user.id;
}

function throwIfError(error) {
  if (error) throw new Error(error.message);
}

export function normalizeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.user_metadata?.name || user.email?.split("@")[0] || "",
    email: user.email || ""
  };
}

export async function signIn(credentials) {
  const { data, error } = await getSupabase().auth.signInWithPassword({
    email: credentials.email.trim().toLowerCase(),
    password: credentials.password
  });
  if (error) throw new Error(error.message);
  return { user: normalizeUser(data.user) };
}

export async function signUp(credentials) {
  const { data, error } = await getSupabase().auth.signUp({
    email: credentials.email.trim().toLowerCase(),
    password: credentials.password,
    options: {
      data: { name: credentials.name.trim() },
      emailRedirectTo: `${window.location.origin}${import.meta.env.BASE_URL}`
    }
  });
  if (error) throw new Error(error.message);
  return {
    user: normalizeUser(data.user),
    requiresEmailConfirmation: !data.session
  };
}

export async function signOut() {
  const { error } = await getSupabase().auth.signOut();
  if (error) throw new Error(error.message);
}

export async function listResumes() {
  const client = getSupabase();
  const userId = await getUserId(client);
  const { data, error } = await client
    .from("resumes")
    .select("id, title, full_name, email, phone, location, summary, education, experience, skills, projects, created_at, updated_at")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });
  throwIfError(error);
  return data;
}

export async function saveResume(resume, editingId) {
  const client = getSupabase();
  const userId = await getUserId(client);
  const values = Object.fromEntries(
    resumeFields.map((field) => [field, typeof resume[field] === "string" ? resume[field] : ""])
  );
  values.title = values.title.trim() || "My Resume";

  const query = editingId
    ? client.from("resumes").update(values).eq("id", editingId).eq("user_id", userId)
    : client.from("resumes").insert({ ...values, user_id: userId });
  const { data, error } = await query.select("*").maybeSingle();
  throwIfError(error);
  if (!data) throw new Error("Resume not found.");
  return data;
}

export async function deleteResume(id) {
  const client = getSupabase();
  const userId = await getUserId(client);
  const { data, error } = await client
    .from("resumes")
    .delete()
    .eq("id", id)
    .eq("user_id", userId)
    .select("id")
    .maybeSingle();
  throwIfError(error);
  if (!data) throw new Error("Resume not found.");
}

export async function getStats() {
  const client = getSupabase();
  const [resumeCount, letterCount] = await Promise.all([
    client.from("resumes").select("id", { count: "exact", head: true }),
    client.from("cover_letters").select("id", { count: "exact", head: true })
  ]);
  throwIfError(resumeCount.error);
  throwIfError(letterCount.error);
  return { resumes: resumeCount.count || 0, coverLetters: letterCount.count || 0 };
}

export function analyzeResume(resume) {
  const text = [resume.summary, resume.education, resume.experience, resume.skills, resume.projects].filter(Boolean).join(" ");
  const skills = String(resume.skills || "").split(/[,;\n]/).map((skill) => skill.trim()).filter(Boolean);
  const suggestions = [];
  if (String(resume.summary || "").trim().length < 60) suggestions.push("Write a focused professional summary of 2–4 sentences.");
  if (!resume.experience?.trim()) suggestions.push("Add internships, volunteering, freelance work or relevant academic experience.");
  if (skills.length < 5) suggestions.push("Add at least 5 relevant technical and soft skills.");
  if (!resume.projects?.trim()) suggestions.push("Include 1–3 projects and explain your contribution and results.");
  if (!/\b(increased|reduced|built|created|improved|managed|developed|designed|led)\b/i.test(text)) {
    suggestions.push("Start bullet points with strong action verbs such as Built, Designed, Improved or Led.");
  }
  if (!/\b(\d+%|\d+\+? users|\d+\+? projects|\d+\+? members)\b/i.test(text)) {
    suggestions.push("Where truthful, add measurable results (numbers, time saved, users or performance improvements).");
  }
  const score = Math.max(35, Math.min(98, 100 - suggestions.length * 11));
  return {
    score,
    label: score >= 80 ? "Strong foundation" : score >= 60 ? "Good start" : "Needs improvement",
    suggestions: suggestions.length ? suggestions : ["Your resume has a useful foundation. Tailor it to each job description and proofread carefully."],
    note: "This is a rule-based educational review, not an AI model or a guarantee of ATS performance."
  };
}

export async function generateCoverLetter({ jobTitle, company, name, skills, experience }) {
  if (!jobTitle?.trim() || !company?.trim()) {
    throw new Error("Job title and company are required.");
  }
  const client = getSupabase();
  const userId = await getUserId(client);
  const content = `Dear Hiring Manager,\n\nI am writing to express my interest in the ${jobTitle} position at ${company}. I am enthusiastic about the opportunity to contribute, learn and grow with your team.\n\n${experience?.trim() ? `Through my experience in ${experience.trim()}, I have developed practical skills and a thoughtful approach to solving problems.` : "Through my academic work and personal projects, I have developed a strong foundation and a willingness to take on new challenges."} ${skills?.trim() ? `My relevant skills include ${skills.trim()}.` : "I am eager to apply my skills and continue developing professionally."}\n\nI would welcome the opportunity to discuss how my background and motivation align with your needs. Thank you for your time and consideration.\n\nSincerely,\n${name?.trim() || "Your Name"}`;
  const { error } = await client.from("cover_letters").insert({
    user_id: userId,
    job_title: jobTitle.trim(),
    company: company.trim(),
    content
  });
  throwIfError(error);
  return { content, note: "Starter template generated. Personalize it before applying." };
}
