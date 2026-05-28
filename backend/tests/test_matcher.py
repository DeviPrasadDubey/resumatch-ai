"""Matcher and scorer tests."""

import pytest

from app.services.nlp_processor import NLPProcessor
from app.services.scorer import ScorerService


def test_keyword_overlap_score() -> None:
    scorer = ScorerService()
    score = scorer.keyword_overlap_score(["python", "aws"], ["python", "aws", "docker"])
    assert score == pytest.approx(66.7, rel=0.1)


def test_analyze_text() -> None:
    matcher = MatcherService()
    resume = (
        "John Doe\njohn@example.com\n"
        "5 years experience\nSkills: Python, SQL, pandas, Tableau\n"
        "Built dashboards and ran experiments."
    )
    job = (
        "Data Analyst role requiring SQL, Python, pandas, Tableau, "
        "stakeholder management, ETL, and dashboarding. "
        "Experience with AWS and Airflow preferred."
    ) * 3

    result = matcher.analyze_text(resume, job)
    assert result["scores"].overall >= 0
    assert isinstance(result["matched_keywords"], list)
    assert isinstance(result["missing_keywords"], list)

    nlp = NLPProcessor()
    matched, missing, gaps = nlp.summarize_skills_gap(
        ["python", "react"],
        ["python", "docker", "kubernetes"],
    )
    assert "python" in matched
    assert "docker" in missing
    assert len(gaps) >= 1
