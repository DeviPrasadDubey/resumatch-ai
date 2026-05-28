from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List
from app.services.scorer import ats_scorer
from app.services.ai_service import AIService
import time

router = APIRouter()

# ---------------------------------------------------------------------------
# Lazy AI singleton — only instantiated when first needed
# ---------------------------------------------------------------------------
_ai: Optional[AIService] = None

def _get_ai() -> AIService:
    global _ai
    if _ai is None:
        _ai = AIService()
    return _ai

async def _generate_insights(result: dict, resume_text: str, jd_text: str) -> dict:
    """Best-effort AI insights — returns empty dict on any failure."""
    try:
        raw = await _get_ai().generate_insights(result, resume_text, jd_text)
        import json
        return json.loads(raw) if isinstance(raw, str) else (raw or {})
    except Exception:
        return {}

# ---------------------------------------------------------------------------
# Request models
# ---------------------------------------------------------------------------

class AnalyzeRequest(BaseModel):
    resume_text: str
    job_description: str
    job_title: Optional[str] = ""
    company: Optional[str] = ""


class RecreateRequest(BaseModel):
    resume_text: str
    job_description: str
    job_title: Optional[str] = ""


class JobItem(BaseModel):
    title: str
    description: str
    company: Optional[str] = ""


class CompareRequest(BaseModel):
    resume_text: str
    jobs: List[JobItem]

# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@router.post("/analyze", response_model=None)
async def analyze_resume(req: AnalyzeRequest):
    if len(req.resume_text.strip()) < 50:
        raise HTTPException(400, "Resume text too short")
    if len(req.job_description.strip()) < 50:
        raise HTTPException(400, "Job description too short")
    try:
        start = time.time()
        result = ats_scorer.calculate_full_score(
            req.resume_text,
            req.job_description,
            req.job_title or "",
        )
        insights = await _generate_insights(result, req.resume_text, req.job_description)
        result["ai_insights"] = insights
        result["job_title"] = req.job_title
        result["company"] = req.company
        result["processing_time"] = round(time.time() - start, 2)
        return {"success": True, "data": result}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Analysis failed: {str(e)}")


@router.post("/recreate", response_model=None)
async def recreate_resume(req: RecreateRequest):
    return {
        "success": True,
        "data": {
            "full_resume": req.resume_text,
            "changes_made": [],
            "keywords_added": [],
        },
    }


@router.post("/rewrite-section", response_model=None)
async def rewrite_section():
    return {"success": True, "rewritten_text": ""}


@router.post("/compare-multiple", response_model=None)
async def compare_multiple(req: CompareRequest):
    return {"success": True, "results": [], "best_match": ""}
