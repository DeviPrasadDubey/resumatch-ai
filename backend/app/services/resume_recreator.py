import httpx
import os
import json
from app.ml.keyword_extractor import keyword_extractor

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GEMINI_URL = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={GEMINI_API_KEY}"

async def call_gemini(prompt: str) -> str:
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0.7, "maxOutputTokens": 2000}
    }
    async with httpx.AsyncClient(timeout=60) as client:
        response = await client.post(GEMINI_URL, json=payload)
        data = response.json()
        return data["candidates"][0]["content"]["parts"][0]["text"]

async def recreate_resume(resume_text: str, jd_text: str, job_title: str = "") -> dict:
    kw_result = keyword_extractor.extract_tfidf_keywords(resume_text, jd_text)
    missing_keywords = kw_result["missing"][:15]
    matched_keywords = kw_result["matched"][:15]

    prompt = f"""
You are an expert ATS resume writer. Rewrite this resume to perfectly match the job description.

RULES:
1. Keep ALL real information (name, education, companies, dates) — do NOT invent facts
2. Naturally inject these MISSING keywords into relevant sections: {missing_keywords}
3. Keep these MATCHED keywords prominent: {matched_keywords}
4. Use strong action verbs (Developed, Implemented, Optimized, Led, Built, Designed)
5. Quantify achievements where possible (add realistic % or metrics if missing)
6. Match the tone and language style of the job description
7. Keep the same section structure but optimize content

JOB DESCRIPTION:
{jd_text[:1000]}

ORIGINAL RESUME:
{resume_text[:2000]}

Return a JSON object with these exact keys:
{{
  "summary": "rewritten 3-4 line professional summary with keywords",
  "experience": "rewritten experience section with keywords injected naturally",
  "skills": "optimized skills section — add missing technical skills",
  "projects": "rewritten projects highlighting relevant technologies",
  "education": "education section (keep as-is mostly)",
  "full_resume": "complete rewritten resume in clean text format",
  "changes_made": ["change 1", "change 2", "change 3", "change 4", "change 5"],
  "keywords_added": {missing_keywords[:8]},
  "new_score_estimate": 85
}}

Return ONLY the JSON, no markdown, no explanation.
"""
    try:
        result = await call_gemini(prompt)
        clean = result.strip().replace("```json","").replace("```","").strip()
        parsed = json.loads(clean)
        return {"success": True, "data": parsed}
    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "data": {
                "full_resume": resume_text,
                "changes_made": ["Could not process — please try again"],
                "keywords_added": [],
                "new_score_estimate": 0
            }
        }

async def rewrite_section(section_type: str, original_text: str, jd_text: str, missing_keywords: list) -> str:
    prompt = f"""
You are an expert resume writer. Rewrite ONLY this {section_type} section.

RULES:
1. Keep all real facts, companies, dates
2. Inject these keywords naturally: {missing_keywords[:8]}
3. Use strong action verbs
4. Be concise but impactful
5. Match ATS-friendly format

Job Description context:
{jd_text[:500]}

Original {section_type}:
{original_text}

Return ONLY the rewritten {section_type} text. No explanation, no JSON.
"""
    return await call_gemini(prompt)
