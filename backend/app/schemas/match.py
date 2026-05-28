"""Pydantic schemas for matching, scoring and optimization."""

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field


# ── Core score breakdown (AI-analysis endpoints) ──────────────────────────────

class ScoreBreakdown(BaseModel):
    keyword_score: float = 0.0
    semantic_score: float = 0.0
    skills_score: float = 0.0
    experience_score: float = 0.0
    education_score: float = 0.0


class KeywordMatch(BaseModel):
    keyword: str
    relevance: str = "medium"


class Recommendation(BaseModel):
    priority: int
    action: str
    impact: str = "medium"


class AnalyzeRequest(BaseModel):
    resume_text: str
    job_description: str
    job_title: Optional[str] = ""
    company: Optional[str] = ""


class AnalyzeResponse(BaseModel):
    overall_score: float
    scores: ScoreBreakdown
    matched_keywords: List[str] = []
    missing_keywords: List[str] = []
    matched_skills: List[str] = []
    missing_skills: List[str] = []
    strengths: List[str] = []
    weaknesses: List[str] = []
    recommendations: List[Recommendation] = []
    job_title: Optional[str] = ""
    company: Optional[str] = ""


class OptimizeRequest(BaseModel):
    section_type: str
    original_text: str
    job_description: str
    tone: Optional[str] = "professional"


class OptimizeResponse(BaseModel):
    optimized_text: str
    section_type: str


class CompareRequest(BaseModel):
    resume_text: str
    jobs: List[dict]


class CompareResponse(BaseModel):
    results: List[dict]


# ── Match scores used by the matcher engine and route responses ───────────────

class MatchScores(BaseModel):
    """Numeric score components used by the matcher pipeline and API routes."""

    overall: Optional[float] = 0.0
    keywords: Optional[float] = 0.0
    skills: Optional[float] = 0.0
    experience: Optional[float] = 0.0
    education: Optional[float] = 0.0
    semantic: Optional[float] = 0.0


# ── DB-backed match request / response ───────────────────────────────────────

class MatchRequest(BaseModel):
    """Request body for resume–job matching (DB-backed)."""

    resume_id: int
    job_id: int


class MatchResponse(BaseModel):
    """Match analysis response."""

    success: Optional[bool] = True
    scores: Optional[MatchScores] = None
    matched_keywords: Optional[List[str]] = Field(default_factory=list)
    missing_keywords: Optional[List[str]] = Field(default_factory=list)


# ── Multi-job compare (DB-backed) ─────────────────────────────────────────────

class CompareItem(BaseModel):
    """Single job comparison entry (DB-backed compare)."""

    job_id: int
    job_title: str
    company: Optional[str] = None
    scores: MatchScores


class CompareJobsRequest(BaseModel):
    """Compare one resume against multiple stored jobs."""

    resume_id: int
    job_ids: List[int] = Field(..., min_length=1, max_length=10)


class CompareJobsResponse(BaseModel):
    """Multi-job comparison result (DB-backed)."""

    resume_id: int
    comparisons: List[CompareItem]


# ── Inline multi-job compare (text-based, used by frontend Compare page) ──────

class CompareMultipleJob(BaseModel):
    """Single inline job input for text-based multi-compare."""

    title: str = Field(..., min_length=1, max_length=255)
    company: Optional[str] = Field(default=None, max_length=255)
    description: str = Field(..., min_length=200)


class CompareMultipleRequest(BaseModel):
    """Compare one resume against up to 5 inline job descriptions."""

    resume_text: str = Field(..., min_length=50)
    jobs: List[CompareMultipleJob] = Field(..., min_length=1, max_length=5)


class CompareMultipleJobResult(BaseModel):
    """Single-job result row returned in the comparison table."""

    title: str
    company: Optional[str] = None
    scores: MatchScores
    matched_keywords: List[str] = Field(default_factory=list)
    missing_keywords: List[str] = Field(default_factory=list)
    skills_match: float = Field(..., ge=0, le=100)
    experience_fit: str
    recommendation: str


class CompareMultipleResponse(BaseModel):
    """Response from the /match/compare-multiple endpoint."""

    best_index: int
    results: List[CompareMultipleJobResult]


# ── ATS readability report — must be defined BEFORE AnalysisResult ────────────

class ATSReadabilityReport(BaseModel):
    """ATS readability and formatting analysis."""

    score: Optional[float] = 0.0
    issues: Optional[List[str]] = Field(default_factory=list)
    suggestions: Optional[List[str]] = Field(default_factory=list)


# ── Industry benchmark — must be defined BEFORE AnalysisResult ────────────────

class BenchmarkBucket(BaseModel):
    range: str
    percentage: float


class BenchmarkResponse(BaseModel):
    job_title: Optional[str] = ""
    your_score: Optional[float] = 0.0
    percentile: Optional[float] = 0.0
    avg_score: Optional[float] = 0.0
    sample_size: Optional[int] = 0
    tier: Optional[str] = ""
    distribution: Optional[List[BenchmarkBucket]] = Field(default_factory=list)


# ── Resume freshness — must be defined BEFORE AnalysisResult ──────────────────

class OutdatedTerm(BaseModel):
    term: str
    modern_equivalent: str


class FreshnessResponse(BaseModel):
    freshness_score: Optional[float] = 0.0
    outdated_terms: Optional[List[OutdatedTerm]] = Field(default_factory=list)
    overused_buzzwords: Optional[List[str]] = Field(default_factory=list)
    modern_suggestions: Optional[List[str]] = Field(default_factory=list)


# ── Full analysis result (ATSScorer output) ───────────────────────────────────

class AnalysisResult(BaseModel):
    """Complete ATS analysis result returned by ATSScorer.calculate_full_score."""

    overall_score: float = Field(..., ge=0, le=100)
    keyword_score: float = Field(..., ge=0, le=100)
    semantic_score: float = Field(..., ge=0, le=100)
    skills_score: float = Field(..., ge=0, le=100)
    experience_score: float = Field(..., ge=0, le=100)
    education_score: float = Field(..., ge=0, le=100)
    matched_keywords: List[KeywordMatch] = Field(default_factory=list)
    missing_keywords: List[KeywordMatch] = Field(default_factory=list)
    matched_skills: List[str] = Field(default_factory=list)
    missing_skills: List[str] = Field(default_factory=list)
    strengths: List[str] = Field(default_factory=list)
    weaknesses: List[str] = Field(default_factory=list)
    recommendations: List[Recommendation] = Field(default_factory=list)
    radar_data: dict = Field(default_factory=dict)
    ats_readability: Optional[ATSReadabilityReport] = None
    benchmark: Optional[BenchmarkResponse] = None
    freshness: Optional[FreshnessResponse] = None
    processing_time: float = 0.0


# ── ATS report ────────────────────────────────────────────────────────────────

class ATSReport(BaseModel):
    """ATS simulation report."""

    pass_rate: float
    issues: List[str]
    formatting_score: float
    keyword_density: float


# ── Smart keyword suggestions ─────────────────────────────────────────────────

class KeywordSuggestion(BaseModel):
    text: str
    example: str
    section: str


class KeywordSuggestResponse(BaseModel):
    keyword: str
    suggestions: List[KeywordSuggestion]


# ── AI optimization (DB-backed) ───────────────────────────────────────────────

class DBOptimizeRequest(BaseModel):
    """AI resume optimization request referencing stored resume + job IDs."""

    resume_id: int
    job_id: int
    focus_areas: List[str] = Field(default_factory=list)


class DBOptimizeResponse(BaseModel):
    """Optimized resume suggestions from DB-backed optimization."""

    summary: str
    bullet_improvements: List[str]
    keyword_additions: List[str]
    section_feedback: dict[str, str]
