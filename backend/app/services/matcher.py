"""Semantic matching engine between resumes and job descriptions."""

import json
from datetime import datetime, timezone
from typing import List

from sqlalchemy.orm import Session

from app.core.logging import get_logger
from app.ml.embeddings import EmbeddingService
from app.ml.similarity import cosine_similarity
from app.models.job import JobDescription
from app.models.match import MatchResult
from app.models.resume import Resume
from app.schemas.match import MatchResponse, MatchScores
from app.services.nlp_processor import NLPProcessor
from app.services.scorer import ScorerService

logger = get_logger(__name__)


class MatcherService:
    """Orchestrate resume–job matching and persistence."""

    def __init__(self) -> None:
        self._embeddings = EmbeddingService()
        self._nlp = NLPProcessor()
        self._scorer = ScorerService()

    def match(
        self,
        db: Session,
        resume: Resume,
        job: JobDescription,
        persist: bool = True,
    ) -> MatchResponse:
        """
        Run full match pipeline: embeddings, keywords, scoring, suggestions.
        """
        resume_skills: List[str] = []
        if resume.skills:
            try:
                resume_skills = json.loads(resume.skills)
            except json.JSONDecodeError:
                resume_skills = []

        job_keywords = self._nlp.extract_job_keywords(job.raw_text, resume.raw_text)
        if job.required_skills:
            try:
                stored = json.loads(job.required_skills)
                job_keywords = list({*job_keywords, *[k.lower() for k in stored]})
            except json.JSONDecodeError:
                pass

        resume_emb = self._embeddings.encode_single(resume.raw_text[:8000])
        job_emb = self._embeddings.encode_single(job.raw_text[:8000])
        similarity = cosine_similarity(resume_emb, job_emb)

        matched, missing, skill_gaps = self._nlp.summarize_skills_gap(
            resume_skills or self._nlp.extract_resume_keywords(resume.raw_text),
            job_keywords,
        )

        breakdown, _ats = self._scorer.compute_breakdown(
            similarity,
            matched,
            job_keywords,
            resume.raw_text,
        )

        suggestions = self._generate_suggestions(breakdown, missing, skill_gaps)

        match_record = None
        if persist:
            match_record = MatchResult(
                resume_id=resume.id,
                job_id=job.id,
                overall_score=breakdown.overall,
                semantic_score=breakdown.semantic,
                keyword_score=breakdown.keyword,
                ats_score=breakdown.ats,
                matched_keywords=json.dumps(matched),
                missing_keywords=json.dumps(missing),
                skill_gaps=json.dumps(skill_gaps),
                suggestions=json.dumps(suggestions),
            )
            db.add(match_record)
            db.commit()
            db.refresh(match_record)

        return MatchResponse(
            id=match_record.id if match_record else 0,
            resume_id=resume.id,
            job_id=job.id,
            scores=breakdown,
            matched_keywords=matched,
            missing_keywords=missing,
            skill_gaps=skill_gaps,
            suggestions=suggestions,
            created_at=match_record.created_at
            if match_record
            else datetime.now(timezone.utc),
        )

    def analyze_text(self, resume_text: str, job_text: str) -> dict:
        """
        Analyze resume text against a job description without database persistence.

        Returns:
            Dict compatible with AnalyzeResponse.
        """
        job_keywords = self._nlp.extract_job_keywords(job_text, resume_text)
        resume_keywords = self._nlp.extract_resume_keywords(resume_text, job_text)

        resume_emb = self._embeddings.encode_single(resume_text[:8000])
        job_emb = self._embeddings.encode_single(job_text[:8000])
        similarity = cosine_similarity(resume_emb, job_emb)

        matched, missing, skill_gaps = self._nlp.summarize_skills_gap(
            resume_keywords,
            job_keywords,
        )

        breakdown, _ats = self._scorer.compute_breakdown(
            similarity,
            matched,
            job_keywords,
            resume_text,
        )
        suggestions = self._generate_suggestions(breakdown, missing, skill_gaps)

        return {
            "scores": breakdown,
            "matched_keywords": matched,
            "missing_keywords": missing,
            "skill_gaps": skill_gaps,
            "suggestions": suggestions,
            "job_keywords": job_keywords,
        }

    def _generate_suggestions(
        self,
        scores: MatchScores,
        missing: List[str],
        skill_gaps: List[str],
    ) -> List[str]:
        """Rule-based improvement suggestions."""
        suggestions: List[str] = []

        if scores.overall < 60:
            suggestions.append(
                "Overall match is low — tailor your summary and top bullets to this role."
            )
        if scores.keyword < 50 and missing:
            top = ", ".join(missing[:8])
            suggestions.append(f"Add these job keywords where truthful: {top}")
        if scores.semantic < 55:
            suggestions.append(
                "Rephrase experience bullets to mirror the job's responsibilities and outcomes."
            )
        if scores.ats < 70:
            suggestions.append(
                "Use standard section headers and avoid tables or graphics for ATS compatibility."
            )
        for gap in skill_gaps[:5]:
            suggestions.append(f"Highlight experience with: {gap}")

        if not suggestions:
            suggestions.append("Strong match — polish quantified achievements in your top 3 bullets.")

        return suggestions[:10]
