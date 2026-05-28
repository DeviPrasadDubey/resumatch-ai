import asyncio
import json
import os
from typing import Any, AsyncGenerator, Dict, List

import httpx

# ------------------------------
# Gemini (Gemini 2.0 Flash)
# ------------------------------

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "your_gemini_key_here")
GEMINI_URL = (
    "https://generativelanguage.googleapis.com/v1beta/models/"
    f"gemini-2.0-flash:generateContent?key={GEMINI_API_KEY}"
)


async def call_gemini(prompt: str, system: str = "") -> str:
    """
    Make a single request to Gemini and return the generated text.

    Note: Gemini "streaming" isn't used here; higher-level streaming is simulated
    by chunking the final text in our streaming endpoints.
    """
    full_prompt = f"{system}\n\n{prompt}" if system else prompt
    payload: Dict[str, Any] = {
        "contents": [{"parts": [{"text": full_prompt}]}],
        "generationConfig": {"temperature": 0.7, "maxOutputTokens": 1500},
    }
    async with httpx.AsyncClient(timeout=30) as client:
        response = await client.post(GEMINI_URL, json=payload)
        data = response.json()
        return data["candidates"][0]["content"]["parts"][0]["text"]


def _chunk_text(text: str, *, chunk_size: int = 120) -> List[str]:
    if not text:
        return []
    return [text[i : i + chunk_size] for i in range(0, len(text), chunk_size)]


def _strip_code_fences(s: str) -> str:
    # Common Gemini habit: wrap JSON in ```json ... ```
    return s.strip().replace("```json", "").replace("```", "")


async def generate_insights(analysis: dict, resume_text: str, jd_text: str) -> dict:
    system = (
        "You are an expert ATS resume coach with 15 years experience at top tech "
        "companies. Give brutally honest, actionable advice."
    )
    prompt = f"""
Analyze this resume match result and give feedback:
Overall Score: {analysis.get('overall_score')}%
Matched Keywords: {analysis.get('matched_keywords')}
Missing Keywords: {analysis.get('missing_keywords')}

Return ONLY valid JSON like this:
{{
  "strengths": ["strength 1", "strength 2", "strength 3"],
  "weaknesses": ["weakness 1", "weakness 2", "weakness 3"],
  "actions": ["action 1", "action 2", "action 3", "action 4", "action 5"]
}}
"""
    try:
        result = await call_gemini(prompt, system)
    except Exception:
        result = ""
    try:
        clean = _strip_code_fences(result)
        return json.loads(clean)
    except Exception:
        return {
            "strengths": [
                "Strong keyword alignment",
                "Relevant experience",
                "Good education match",
            ],
            "weaknesses": [
                "Missing some technical keywords",
                "Could quantify achievements more",
                "Some skill gaps exist",
            ],
            "actions": [
                "Add missing keywords naturally",
                "Quantify your impact with numbers",
                "Add relevant certifications",
                "Tailor summary to job",
                "Highlight matching projects",
            ],
        }


async def optimize_section(
    section_type: str, original_text: str, jd_text: str, tone: str = "professional"
) -> str:
    system = (
        "You are an expert resume writer specializing in ATS optimization. "
        "Rewrite concisely and powerfully."
    )
    prompt = f"""
Rewrite this {section_type} section to match the job description.
Include missing keywords naturally. Use strong action verbs. Quantify achievements.
Tone: {tone}

Original {section_type}:
{original_text}

Job Description Keywords:
{jd_text[:500]}

Return ONLY the rewritten section text, nothing else.
"""
    try:
        return await call_gemini(prompt, system)
    except Exception:
        # Last resort: keep the original content rather than failing the request.
        return original_text


async def chat_response(message: str, context: dict) -> str:
    system = f"""You are ResuMatch AI, an expert career coach.
You are helping a candidate with their resume.
Context: Job={context.get('job_title','')}, Score={context.get('match_score',0)}%,
Missing Keywords={context.get('missing_keywords',[])}
Be specific, actionable, and encouraging. Keep response under 150 words."""
    try:
        return await call_gemini(message, system)
    except Exception:
        return "Focus on aligning your resume wording to the job description and quantify your impact with concrete results."


async def generate_cover_letter(
    resume_text: str,
    jd_text: str,
    job_title: str,
    company: str,
    tone: str = "professional",
) -> str:
    system = (
        "You are an expert cover letter writer. Write compelling, personalized "
        "cover letters."
    )
    prompt = f"""
Write a professional cover letter in a {tone} tone for:
Job: {job_title} at {company}

Resume highlights:
{resume_text[:600]}

Job requires:
{jd_text[:600]}

Write 3 paragraphs exactly:
1) Hook (why you fit)
2) Experience Match (2-3 evidence points tied to the JD)
3) Close (interest + next steps)

Under 250 words. No bullets. No markdown. Plain text only.
"""
    try:
        return await call_gemini(prompt, system)
    except Exception:
        resume_snippet = resume_text.strip().replace("\n", " ")
        resume_snippet = resume_snippet[:220]
        return (
            f"I'm excited to apply for the {job_title} role at {company}. "
            f"Based on your job description, I believe my experience aligns well--especially in areas like {resume_snippet}.\n\n"
            f"In previous work, I delivered measurable results by applying relevant tools and responsibilities similar to those you listed. "
            f"I'm comfortable communicating with cross-functional stakeholders and turning requirements into outcomes.\n\n"
            f"Thank you for your time and consideration. I'd welcome the opportunity to discuss how I can contribute to your team."
        )


async def generate_report_summary(analysis_result: dict) -> str:
    system = (
        "You are a professional career-doc writer. Summarize ATS analysis "
        "results for a candidate."
    )
    payload = json.dumps(analysis_result, default=str)[:2500]
    prompt = f"""
Create a ~200 word executive summary for a PDF report from this analysis JSON.
Return plain text only, no markdown, no headings, no bullets.

Analysis JSON:
{payload}
"""
    try:
        return await call_gemini(prompt, system)
    except Exception:
        overall = analysis_result.get("overall_score", 0)
        return f"This resume achieved an overall ATS match score of {overall:.0f}/100. The strongest alignment is in the core keywords and job-relevant experience. Key gaps are addressed with actionable improvements focused on missing terms, stronger impact metrics, and ATS-friendly formatting."


async def keyword_suggest(
    keyword: str, resume_section: str, context: dict
) -> dict:
    system = (
        "You are an ATS resume coach. Suggest natural ways to include a missing "
        "keyword without fluff. Return valid JSON only."
    )
    context_json = json.dumps(context, default=str)[:2000]
    prompt = f"""
Missing keyword: {keyword}
Resume section to update: {resume_section}
Context JSON: {context_json}

Return ONLY valid JSON:
{{
  "keyword": "{keyword}",
  "suggestions": [
    {{
      "text": "one natural sentence or short bullet that includes the keyword",
      "example": "a brief example of where/how the keyword would appear",
      "section": "{resume_section}"
    }},
    {{
      "text": "another variation",
      "example": "brief example",
      "section": "{resume_section}"
    }}
  ]
}}

Return 2-3 suggestions total.
"""
    try:
        result = await call_gemini(prompt, system)
    except Exception:
        result = ""
    try:
        clean = _strip_code_fences(result)
        return json.loads(clean)
    except Exception:
        # Conservative fallback: deterministic, still useful.
        base = keyword.strip()
        suggestions = [
            {
                "text": f"Include {base} in a skills bullet with a concrete outcome.",
                "example": f"Example: \"Skills: {base} (impact: improved X by Y%).\"",
                "section": resume_section,
            },
            {
                "text": f"Add {base} to a relevant achievement bullet and quantify the result.",
                "example": f"Example: \"Delivered results using {base}, reducing time by N%.\"",
                "section": resume_section,
            },
            {
                "text": f"Mirror the job description language for {base} while keeping it truthful.",
                "example": f"Example: \"Implemented {base} aligned to the job's responsibilities.\"",
                "section": resume_section,
            },
        ]
        return {"keyword": keyword, "suggestions": suggestions[:3]}


class AIService:
    """
    Gemini-backed AI service used by FastAPI dependency injection.

    Routes expect:
      - Streaming methods return async generators of text chunks.
      - `generate_insights` returns a JSON string (so routes can json.loads()).
      - `generate_report_summary` returns plain text.
    """

    async def stream_optimize_section(
        self,
        section_type: str,
        original_text: str,
        job_description: str,
        tone: str = "professional",
    ) -> AsyncGenerator[str, None]:
        full = await optimize_section(
            section_type=section_type,
            original_text=original_text,
            jd_text=job_description,
            tone=tone,
        )
        for chunk in _chunk_text(full):
            yield chunk
            await asyncio.sleep(0)  # let the event loop breathe

    async def stream_chat_with_context(
        self, message: str, context: dict
    ) -> AsyncGenerator[str, None]:
        full = await chat_response(message=message, context=context)
        for chunk in _chunk_text(full, chunk_size=80):
            yield chunk
            await asyncio.sleep(0)

    async def generate_insights(
        self, analysis_result: dict, resume_text: str, jd_text: str
    ) -> str:
        insights = await generate_insights(
            analysis=analysis_result, resume_text=resume_text, jd_text=jd_text
        )
        return json.dumps(insights)

    async def generate_report_summary(self, analysis_result: dict) -> str:
        return await generate_report_summary(analysis_result=analysis_result)

    async def generate_keyword_suggestions(
        self, keyword: str, resume_section: str, context: dict
    ) -> dict:
        return await keyword_suggest(
            keyword=keyword, resume_section=resume_section, context=context
        )

    async def stream_cover_letter(
        self,
        resume_text: str,
        job_description: str,
        job_title: str,
        company_name: str,
        tone: str = "professional",
    ) -> AsyncGenerator[str, None]:
        full = await generate_cover_letter(
            resume_text=resume_text,
            jd_text=job_description,
            job_title=job_title,
            company=company_name,
            tone=tone,
        )
        for chunk in _chunk_text(full, chunk_size=120):
            yield chunk
            await asyncio.sleep(0)
