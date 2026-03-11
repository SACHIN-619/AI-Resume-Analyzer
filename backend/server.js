// Load .env from the project root (works regardless of which directory you run from)
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const express = require("express");
const cors = require("cors");
const { spawn } = require("child_process");

const app = express();
const PORT = process.env.PORT || 5000;

// ─── On Windows "python3" doesn't exist — fall back to "python" ──────────────
const PYTHON = process.platform === "win32" ? "python" : "python3";

app.use(cors());
app.use(express.json({ limit: "2mb" }));

// ─── Health check ─────────────────────────────────────────────────────────────
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "AI Resume Analyzer API is running" });
});

// ─── Main analysis endpoint ───────────────────────────────────────────────────
app.post("/api/analyze", (req, res) => {
  const { resume_text } = req.body;

  if (!resume_text || typeof resume_text !== "string" || resume_text.trim().length < 20) {
    return res.status(400).json({
      error: "Invalid input. Please provide resume text with at least 20 characters.",
    });
  }

  const scriptPath = path.join(__dirname, "../ai_engine/resume_analyzer.py");
  const encodedText = Buffer.from(resume_text).toString("base64");

  const py = spawn(PYTHON, [scriptPath, "--stdin-b64"], {
    env: {
      ...process.env,
      HUGGINGFACE_API_KEY: process.env.HUGGINGFACE_API_KEY || "",
    },
  });

  // ─── Kill the subprocess if it takes more than 60 seconds ─────────────────
  const timeout = setTimeout(() => {
    py.kill("SIGTERM");
    if (!res.headersSent) {
      res.status(504).json({ error: "Analysis timed out. Please try again." });
    }
  }, 60000);

  py.stdin.write(encodedText);
  py.stdin.end();

  let output = "";
  let errorOutput = "";

  py.stdout.on("data", (data) => { output += data.toString(); });
  py.stderr.on("data", (data) => { errorOutput += data.toString(); });

  py.on("close", (code) => {
    clearTimeout(timeout);

    if (res.headersSent) return; // already responded (e.g. timeout)

    if (code !== 0) {
      console.error("Python error:", errorOutput);
      return res.status(500).json({
        error: "Analysis failed. Make sure Python is installed and accessible.",
        detail: errorOutput.slice(0, 300),
      });
    }

    try {
      const result = JSON.parse(output.trim());
      if (result.error) {
        return res.status(400).json({ error: result.error });
      }
      res.json(result);
    } catch (parseErr) {
      console.error("JSON parse error. Raw output:", output.slice(0, 300));
      res.status(500).json({ error: "Failed to parse analysis result." });
    }
  });

  py.on("error", (err) => {
    clearTimeout(timeout);
    if (res.headersSent) return;
    // Friendly message when Python is not found on PATH
    if (err.code === "ENOENT") {
      return res.status(500).json({
        error: `Python not found. Make sure Python is installed and '${PYTHON}' is on your PATH.`,
      });
    }
    res.status(500).json({ error: `Failed to start Python process: ${err.message}` });
  });
});

// ─── 404 fallback ─────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: "Endpoint not found." });
});

// ─── Start server — graceful error if port is already in use ─────────────────
const server = app.listen(PORT, () => {
  console.log(`\n🚀 AI Resume Analyzer API running on http://localhost:${PORT}`);
  console.log(`   Health check: http://localhost:${PORT}/api/health`);
  console.log(`   Python binary: ${PYTHON}\n`);
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`\n❌ Port ${PORT} is already in use.`);
    console.error(`   Either stop the other process or change PORT in your .env file.\n`);
  } else {
    console.error("Server error:", err);
  }
  process.exit(1);
});
