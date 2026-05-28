"""AI service parsing tests."""

from app.services.ai_service import AIService


def test_parse_optimize_response_valid_json() -> None:
    service = AIService()
    raw = """{
        "summary": "Strong technical background.",
        "bullet_improvements": ["Quantify impact on project X"],
        "keyword_additions": ["kubernetes"],
        "section_feedback": {"experience": "Add metrics"}
    }"""
    result = service._parse_optimize_response(raw)
    assert result.summary == "Strong technical background."
    assert len(result.bullet_improvements) == 1
    assert "kubernetes" in result.keyword_additions


def test_parse_optimize_response_fallback() -> None:
    service = AIService()
    result = service._parse_optimize_response("Not valid json at all")
    assert result.summary
    assert "general" in result.section_feedback
