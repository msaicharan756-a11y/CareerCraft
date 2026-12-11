require("dotenv").config();
const express = require("express");
const cors = require("cors");
require("./config/supabase");
const resumeRoutes = require("./routes/resumes");
const toolRoutes = require("./routes/tools");

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", app: "CareerCraft API" });
});

app.use("/api/resumes", resumeRoutes);
app.use("/api/tools", toolRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: "Request failed. Check the API and Supabase configuration." });
});

const port = Number(process.env.PORT || 5000);
app.listen(port, () => console.log(`CareerCraft API running at http://localhost:${port}`));
