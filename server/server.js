require("dotenv").config();
const express = require("express");
const cors = require("cors");
const db = require("./config/db");
const authRoutes = require("./routes/auth");
const resumeRoutes = require("./routes/resumes");
const toolRoutes = require("./routes/tools");

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", async (req, res) => {
  try {
    await db.query("SELECT 1");
    res.json({ status: "ok", database: "connected", app: "CareerCraft API" });
  } catch {
    res.status(503).json({ status: "error", database: "not connected" });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/resumes", resumeRoutes);
app.use("/api/tools", toolRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: "Server error. Check the backend terminal and database connection." });
});

const port = Number(process.env.PORT || 5000);
app.listen(port, () => console.log(`CareerCraft API running at http://localhost:${port}`));
