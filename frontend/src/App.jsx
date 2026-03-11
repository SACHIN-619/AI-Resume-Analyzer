import React, { useState, useCallback } from "react";
import axios from "axios";
import "./App.css";

// Vite uses VITE_ prefix for env vars; falls back to relative path (proxied by vite.config.js)
const API_BASE = import.meta.env.VITE_API_URL || "";

// ── Score Ring ────────────────────────────────────────────────────────────────
function ScoreRing({ score }) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color = score >= 75 ? "#00e5a0" : score >= 50 ? "#f5c542" : "#ff5c6a";

  return (
    <div className="score-ring-wrap">
      <svg width="140" height="140" viewBox="0 0 140 140">
        <circle cx="70" cy="70" r={radius} className="ring-bg" />
        <circle
          cx="70" cy="70" r={radius}
          stroke={color}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          fill="none"
          transform="rotate(-90 70 70)"
          className="ring-progress"
        />
      </svg>
      <div className="score-text">
        <span className="score-number" style={{ color }}>{score}</span>
        <span className="score-label">ATS Score</span>
      </div>
    </div>
  );
}

// ── Skill Pill ────────────────────────────────────────────────────────────────
function Pill({ label, type }) {
  return <span className={`pill pill--${type}`}>{label}</span>;
}

// ── Results Panel ─────────────────────────────────────────────────────────────
function Results({ data }) {
  return (
    <section className="results">
      <div className="results-header">
        <ScoreRing score={data.ats_score} />
        <div className="results-meta">
          <div className="exp-badge">{data.experience_level}</div>
          <p className="results-tagline">
            {data.ats_score >= 75
              ? "Strong profile — you're competitive for most roles."
              : data.ats_score >= 50
              ? "Decent start — a few targeted improvements will help significantly."
              : "Needs work — focus on the recommendations below."}
          </p>
        </div>
      </div>

      <div className="cards-grid">
        <div className="card">
          <div className="card-title">
            <span className="card-icon">✦</span> Detected Skills
            <span className="card-count">{data.skills_detected.length}</span>
          </div>
          <div className="pills-wrap">
            {data.skills_detected.length > 0 ? (
              data.skills_detected.map((s) => <Pill key={s} label={s} type="detected" />)
            ) : (
              <p className="empty-note">No recognizable skills found.</p>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-title">
            <span className="card-icon">◈</span> Missing Skills
            <span className="card-count card-count--miss">{data.missing_skills.length}</span>
          </div>
          <div className="pills-wrap">
            {data.missing_skills.length > 0 ? (
              data.missing_skills.map((s) => <Pill key={s} label={s} type="missing" />)
            ) : (
              <p className="empty-note">Great — no critical gaps found!</p>
            )}
          </div>
        </div>
      </div>

      <div className="card card--full">
        <div className="card-title">
          <span className="card-icon">◎</span> Recommendations
        </div>
        <ol className="rec-list">
          {data.recommendations.map((rec, i) => (
            <li key={i} className="rec-item">
              <span className="rec-num">{String(i + 1).padStart(2, "0")}</span>
              <span>{rec}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function App() {
  const [resumeText, setResumeText] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [dragOver, setDragOver] = useState(false);

  const handleAnalyze = async () => {
    if (!resumeText.trim()) {
      setError("Please paste your resume text or upload a file.");
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const { data } = await axios.post(`${API_BASE}/api/analyze`, {
        resume_text: resumeText,
      });
      setResult(data);
    } catch (err) {
      const msg =
        err.response?.data?.error ||
        "Could not connect to the analysis server. Make sure the backend is running on port 5000.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleFile = useCallback((file) => {
    if (!file) return;
    if (file.type === "application/pdf") {
      setError("PDF parsing is not supported yet. Please paste your resume text manually.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => setResumeText(e.target.result);
    reader.readAsText(file);
    setError(null);
  }, []);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const handleReset = () => {
    setResult(null);
    setResumeText("");
    setError(null);
  };

  return (
    <div className="app">
      <div className="bg-grid" />
      <div className="bg-glow" />

      <header className="header">
        <div className="logo">
          <span className="logo-mark">◈</span>
          <span className="logo-text">Resume<em>AI</em></span>
        </div>
        <p className="header-sub">ATS Score · Skills Gap · Career Recommendations</p>
      </header>

      <main className="main">
        {!result ? (
          <div className="input-section">
            <h1 className="hero-title">
              Analyze your<br />
              <span className="hero-accent">resume in seconds.</span>
            </h1>
            <p className="hero-sub">
              Paste your resume text below or upload a <code>.txt</code> file.<br />
              Get your ATS score, skill gaps, and AI-powered recommendations.
            </p>

            <div
              className={`dropzone ${dragOver ? "dropzone--over" : ""}`}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
            >
              <span className="dropzone-icon">↑</span>
              <span>Drop a <code>.txt</code> file here</span>
              <label className="file-label">
                or browse
                <input
                  type="file"
                  accept=".txt,.md"
                  className="file-input"
                  onChange={(e) => handleFile(e.target.files[0])}
                />
              </label>
            </div>

            <div className="divider"><span>or paste text</span></div>

            <textarea
              className="resume-input"
              placeholder="Paste your full resume here — include work experience, education, skills, and projects..."
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              rows={12}
            />

            {error && <div className="error-banner">{error}</div>}

            <button
              className={`analyze-btn ${loading ? "analyze-btn--loading" : ""}`}
              onClick={handleAnalyze}
              disabled={loading}
            >
              {loading ? <><span className="spinner" /> Analyzing…</> : "Analyze Resume →"}
            </button>
          </div>
        ) : (
          <div className="results-section">
            <div className="results-top-bar">
              <h2 className="results-heading">Analysis Complete</h2>
              <button className="reset-btn" onClick={handleReset}>← Analyze Another</button>
            </div>
            <Results data={result} />
          </div>
        )}
      </main>

      <footer className="footer">
        Built with HuggingFace · facebook/bart-large-cnn · React + Node.js
      </footer>
    </div>
  );
}
