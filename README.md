# ◈ AI Resume Analyzer

A minimal full-stack web app that analyzes resumes using a HuggingFace NLP model.
Get your **ATS Score**, **detected skills**, **skill gaps**, and **AI-powered recommendations**.

> Sachin Kumar · Anurag University

---

## Project Structure

```
AI_resume_analyzer/
├── .env                        ← API key + port (edit this first)
├── .gitignore
├── README.md
├── ai_engine/
│   ├── resume_analyzer.py      ← Python NLP engine
│   └── requirements.txt        ← pip install -r this
├── backend/
│   ├── server.js               ← Express API server
│   └── package.json
├── frontend/
│   ├── index.html              ← Vite entry point
│   ├── vite.config.js          ← Vite config + proxy
│   ├── package.json
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       └── App.css
└── notebooks/
    └── sachinKumar_AnuragUniversity_AI_Resume_Analyzer.ipynb
```

---

## Prerequisites

| Tool    | Version | Check              |
|---------|---------|--------------------|
| Node.js | ≥ 18    | `node -v`          |
| Python  | ≥ 3.8   | `python --version` |

---

## Setup (do this once)

**Step 1 — Edit `.env`** in the project root:
```
HUGGINGFACE_API_KEY=hf_your_key_here
PORT=5000
```
Get a free key at https://huggingface.co/settings/tokens
The app works without a key — only the AI summary line is skipped.

**Step 2 — Install Python dependency:**
```
pip install -r ai_engine/requirements.txt
```

---

## Run Locally

Open **two separate terminals**.

### Terminal 1 — Backend
```
cd backend
npm install
npm start
```
Expected output:
```
🚀 AI Resume Analyzer API running on http://localhost:5000
```

### Terminal 2 — Frontend
```
cd frontend
npm install
npm start
```
Browser opens at **http://localhost:3000**

---

## Troubleshooting

| Error | Fix |
|-------|-----|
| `react-scripts is not recognized` | You're on the old version. Use this fixed version which uses Vite instead. |
| `Port 5000 already in use` | Change `PORT=5001` in `.env` and update `vite.config.js` target to `http://localhost:5001` |
| `python not found` | Install Python and make sure it's on your PATH |
| `ModuleNotFoundError: requests` | Run `pip install -r ai_engine/requirements.txt` |

---

## API

### POST /api/analyze
```json
Request:  { "resume_text": "your resume content here" }

Response: {
  "ats_score": 78,
  "skills_detected": ["Python", "React", "Sql", "Git"],
  "missing_skills": ["Aws", "Docker", "Communication"],
  "experience_level": "Mid Level",
  "recommendations": ["..."]
}
```

---

*MIT License*
