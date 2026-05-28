"""Resume parser tests."""

from pathlib import Path

import pytest

from app.services.resume_parser import ResumeParserService


@pytest.fixture
def parser() -> ResumeParserService:
    return ResumeParserService()


def test_extract_metadata(parser: ResumeParserService) -> None:
    text = """
    John Doe
    john@example.com
    5 years of experience in software development

    Skills:
    Python, FastAPI, React, AWS

    Education:
    BS Computer Science
    """
    sections = {"skills": "Python, FastAPI, React, AWS", "education": "BS Computer Science"}
    meta = parser.extract_metadata(text, sections)

    assert meta["contact_email"] == "john@example.com"
    assert meta["experience_years"] == 5.0
    assert "python" in meta["skills"]


def test_normalize_text(parser: ResumeParserService) -> None:
    raw = "Hello   world\n\n\n\nTest"
    assert parser._normalize_text(raw) == "Hello world\n\nTest"
