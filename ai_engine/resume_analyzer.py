#!/usr/bin/env python3
"""
AI Resume Analyzer - Core Engine
Converted from: sachinKumar_AnuragUniversity_AI_Resume_Analyzer.ipynb
Uses HuggingFace Inference API (facebook/bart-large-cnn)
"""
from __future__ import annotations  # enables list[str], str | None on Python 3.8+

import re
import os
import requests
import json


HUGGINGFACE_API_KEY = os.environ.get("HUGGINGFACE_API_KEY", "")
HF_MODEL_URL = "https://api-inference.huggingface.co/models/facebook/bart-large-cnn"

KNOWN_SKILLS = [
    "python", "java", "javascript", "typescript", "sql", "nosql",
    "machine learning", "deep learning", "ai", "data analysis",
    "react", "angular", "vue", "nodejs", "node.js", "express",
    "aws", "azure", "gcp", "docker", "kubernetes", "git", "linux",
    "tensorflow", "pytorch", "pandas", "numpy", "scikit-learn",
    "communication", "leadership", "teamwork", "agile", "scrum",
    "rest api", "graphql", "mongodb", "postgresql", "mysql",
    "html", "css", "c++", "c#", "r", "matlab", "spark", "hadoop",
    "tableau", "power bi", "excel", "figma", "devops", "ci/cd"
]

COMMON_JOB_SKILLS = [
    "python", "sql", "machine learning", "aws", "docker",
    "communication", "teamwork", "git", "linux", "javascript"
]


def extract_skills(text: str) -> list[str]:
    text_lower = text.lower()
    found = []
    for skill in KNOWN_SKILLS:
        if re.search(r'\b' + re.escape(skill) + r'\b', text_lower):
            found.append(skill.title())
    return list(set(found))


def extract_experience_years(text: str) -> int:
    pattern = r'(\d+)\s*\+?\s*(year|yr)'
    matches = re.findall(pattern, text.lower())
    if matches:
        return max(int(m[0]) for m in matches)
    return 0


def determine_experience_level(years: int) -> str:
    if years == 0:
        return "Fresher / Student"
    elif years <= 2:
        return "Entry Level"
    elif years <= 5:
        return "Mid Level"
    elif years <= 10:
        return "Senior Level"
    else:
        return "Principal / Lead"


def calculate_ats_score(skills: list[str], experience_years: int, text: str) -> int:
    score = 0

    # Skill score (up to 50 pts)
    skill_count = len(skills)
    score += min(50, skill_count * 5)

    # Experience score (up to 20 pts)
    score += min(20, experience_years * 4)

    # Content length score (up to 15 pts)
    word_count = len(text.split())
    if word_count >= 300:
        score += 15
    elif word_count >= 150:
        score += 8
    else:
        score += 3

    # Structural keywords (up to 15 pts)
    structural_terms = ["experience", "education", "skills", "projects", "summary", "objective", "achievements"]
    found_structure = sum(1 for t in structural_terms if t in text.lower())
    score += min(15, found_structure * 2)

    return min(100, score)


def get_missing_skills(detected_skills: list[str]) -> list[str]:
    detected_lower = {s.lower() for s in detected_skills}
    missing = [s.title() for s in COMMON_JOB_SKILLS if s not in detected_lower]
    return missing


def build_recommendations(ats_score: int, missing_skills: list[str], experience_years: int, text: str) -> list[str]:
    recs = []

    if ats_score < 50:
        recs.append("Your ATS score is low — expand your resume with more relevant keywords and skills.")
    elif ats_score < 75:
        recs.append("Good foundation. Optimize keywords further to boost your ATS score above 75.")
    else:
        recs.append("Strong ATS performance. Focus on quantifiable achievements to stand out further.")

    if missing_skills:
        top_missing = missing_skills[:3]
        recs.append(f"Consider learning or highlighting: {', '.join(top_missing)} — these are in high demand.")

    if experience_years == 0:
        recs.append("Add internship, freelance, or academic project experience to strengthen your profile.")
    elif experience_years < 3:
        recs.append("Highlight measurable impact in each role (e.g., 'Reduced load time by 40%').")
    else:
        recs.append("Emphasize leadership, mentoring, or cross-functional collaboration in your experience.")

    if "github" not in text.lower() and "portfolio" not in text.lower():
        recs.append("Include a GitHub profile or portfolio link to showcase your work.")

    if len(text.split()) < 250:
        recs.append("Your resume appears short. Aim for 300–600 words for better ATS parsing.")

    recs.append("Tailor your resume keywords to match each specific job description you apply for.")

    return recs


def call_huggingface_api(text: str) -> str | None:
    if not HUGGINGFACE_API_KEY:
        return None
    headers = {"Authorization": f"Bearer {HUGGINGFACE_API_KEY}"}
    payload = {
        "inputs": text[:1024],
        "parameters": {"max_length": 120, "min_length": 40, "do_sample": False}
    }
    try:
        response = requests.post(HF_MODEL_URL, headers=headers, json=payload, timeout=30)
        if response.status_code == 200:
            result = response.json()
            if isinstance(result, list) and result:
                return result[0].get("summary_text", None)
    except Exception:
        pass
    return None


def analyze_resume(resume_text: str) -> dict:
    """
    Main entry point. Accepts raw resume text and returns structured analysis.
    """
    if not resume_text or len(resume_text.strip()) < 20:
        raise ValueError("Resume text is too short or empty.")

    skills = extract_skills(resume_text)
    experience_years = extract_experience_years(resume_text)
    experience_level = determine_experience_level(experience_years)
    ats_score = calculate_ats_score(skills, experience_years, resume_text)
    missing_skills = get_missing_skills(skills)
    recommendations = build_recommendations(ats_score, missing_skills, experience_years, resume_text)

    # Try HuggingFace API for AI summary (optional enhancement)
    ai_summary = call_huggingface_api(
        f"Resume analysis: {experience_years} years experience. Skills: {', '.join(skills[:8])}. "
        f"Missing skills: {', '.join(missing_skills[:4])}. ATS score: {ats_score}. Provide career advice."
    )
    if ai_summary:
        recommendations.insert(0, f"AI Insight: {ai_summary}")

    return {
        "ats_score": ats_score,
        "skills_detected": skills,
        "missing_skills": missing_skills,
        "experience_level": experience_level,
        "recommendations": recommendations
    }


# ─── CLI Entry Point (called by Node.js backend) ─────────────────────────────
if __name__ == "__main__":
    import sys
    import base64

    args = sys.argv[1:]

    if "--stdin-b64" in args:
        encoded = sys.stdin.read().strip()
        try:
            resume_text = base64.b64decode(encoded).decode("utf-8")
        except Exception as e:
            print(json.dumps({"error": f"Failed to decode input: {str(e)}"}))
            sys.exit(1)
    elif len(args) >= 1:
        resume_text = " ".join(args)
    else:
        print(json.dumps({"error": "No resume text provided."}))
        sys.exit(1)

    try:
        result = analyze_resume(resume_text)
        print(json.dumps(result))
    except ValueError as e:
        print(json.dumps({"error": str(e)}))
        sys.exit(1)
    except Exception as e:
        print(json.dumps({"error": f"Unexpected error: {str(e)}"}))
        sys.exit(1)
