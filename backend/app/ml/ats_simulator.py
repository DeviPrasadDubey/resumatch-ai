"""ATS (Applicant Tracking System) compatibility simulation + full readability analysis."""

import re
from dataclasses import dataclass, field
from typing import Dict, List, Optional

from app.schemas.match import ATSReadabilityReport, ATSReport, ATSSectionInfo

# ── Patterns ───────────────────────────────────────────────────────────────────

_SECTION_NAMES = [
    "summary", "objective", "profile",
    "experience", "work experience", "professional experience", "employment", "work history",
    "education", "academic",
    "skills", "technical skills", "core competencies", "competencies",
    "projects", "personal projects",
    "certifications", "certificates", "licenses",
    "awards", "achievements", "honors",
    "languages",
    "publications", "patents",
    "volunteer", "community",
    "references",
]

_SECTION_RE = re.compile(
    r"^(" + "|".join(re.escape(s) for s in _SECTION_NAMES) + r")\s*:?\s*$",
    re.IGNORECASE | re.MULTILINE,
)

_SPECIAL_CHARS   = re.compile(r"[│├└─◆★►▲▼■□▪◉✦✧❖]")
_TABLE_MARKERS   = re.compile(r"\|{2,}|\t{3,}|={3,}|\+[-+]{3,}\+")
_IMAGE_TAG       = re.compile(r"\[image\]|\[photo\]|\[logo\]|<img", re.IGNORECASE)
_HEADER_FOOTER   = re.compile(
    r"(?:page\s*\d+\s*of\s*\d+|confidential|curriculum\s*vitae)\s*$",
    re.IGNORECASE | re.MULTILINE,
)
_COLUMN_HINT     = re.compile(r"(\s{6,}|\t{2,}){2,}")  # multi-column spacing
_FONT_TAGS       = re.compile(r"<[biu]>|</[biu]>|\*\*|\*|__", re.IGNORECASE)
_URL_RE          = re.compile(r"https?://\S+|linkedin\.com\S*|github\.com\S*")
_EMAIL_RE        = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+")
_PHONE_RE        = re.compile(r"\+?\d[\d\s\-().]{7,}\d")

# Sections an ATS reliably reads (canonical name → list of aliases)
_EXPECTED_SECTIONS: Dict[str, List[str]] = {
    "contact":     [],  # top of resume — inferred
    "summary":     ["summary", "objective", "profile", "about"],
    "experience":  ["experience", "work experience", "professional experience",
                    "employment", "work history"],
    "education":   ["education", "academic background", "academic history"],
    "skills":      ["skills", "technical skills", "core competencies", "competencies"],
    "projects":    ["projects", "personal projects", "key projects"],
    "certifications": ["certifications", "certificates", "licenses"],
}


@dataclass
class ATSIssue:
    message:  str
    severity: str  # low | medium | high
    category: str = "general"


@dataclass
class _ReadabilityState:
    issues:     List[ATSIssue] = field(default_factory=list)
    flags:      List[str]      = field(default_factory=list)
    sections:   List[ATSSectionInfo] = field(default_factory=list)


class ATSSimulator:
    """Simulate ATS parsing rules — quick scan and full readability analysis."""

    # ── Quick scan (used by scorer pipeline) ──────────────────────────────────

    def analyze(self, resume_text: str, job_keywords: List[str]) -> ATSReport:
        """
        Score resume for ATS compatibility given a list of job keywords.
        Returns ATSReport with pass_rate, issues, formatting_score, keyword_density.
        """
        state = _ReadabilityState()
        text  = resume_text or ""

        self._check_length(text, state)
        self._check_special_chars(text, state)
        self._check_tables(text, state)
        self._check_section_headers(text, state)
        self._check_contact(text, state)

        text_lower = text.lower()
        matched = [kw for kw in job_keywords if kw.lower() in text_lower]
        keyword_density = (len(matched) / len(job_keywords) * 100) if job_keywords else 50.0

        if keyword_density < 30:
            state.issues.append(ATSIssue(
                f"Low keyword match ({keyword_density:.0f}%); add role-specific terms",
                "high",
            ))

        formatting_penalty = sum(
            15 if i.severity == "high" else 8 if i.severity == "medium" else 3
            for i in state.issues
        )
        formatting_score = max(0.0, 100.0 - formatting_penalty)
        pass_rate = min(100.0, formatting_score * 0.6 + keyword_density * 0.4)

        return ATSReport(
            pass_rate=round(pass_rate, 1),
            issues=[i.message for i in state.issues],
            formatting_score=round(formatting_score, 1),
            keyword_density=round(keyword_density, 1),
        )

    # ── Full readability analysis (new endpoint) ───────────────────────────────

    def full_analyze(self, resume_text: str) -> ATSReadabilityReport:
        """
        Deep ATS readability analysis — section detection, layout flags, tips.
        Returns ATSReadabilityReport suitable for the ATS Simulator UI panel.
        """
        state = _ReadabilityState()
        text  = resume_text or ""
        text_lower = text.lower()

        # Run all checks
        self._check_length(text, state)
        self._check_special_chars(text, state)
        self._check_tables(text, state)
        self._check_images(text, state)
        self._check_header_footer(text, state)
        self._check_multi_column(text, state)
        self._check_font_markup(text, state)
        self._check_urls(text, state)

        # Section-level readability
        found_headers = {m.group(1).lower() for m in _SECTION_RE.finditer(text)}
        # Check contact as top-of-resume heuristic
        has_contact = bool(_EMAIL_RE.search(text[:500]) or _PHONE_RE.search(text[:500]))

        for canonical, aliases in _EXPECTED_SECTIONS.items():
            if canonical == "contact":
                found = has_contact
                readable = found
                issue = None if found else "Email or phone not found in top 500 chars"
            else:
                matched_alias = next(
                    (a for a in aliases if a.lower() in found_headers), None
                )
                found = matched_alias is not None
                # A section is unreadable if it immediately follows a table marker
                # or is sandwiched in heavy special-char zones
                readable = found and not _TABLE_MARKERS.search(
                    text[max(0, text_lower.find(matched_alias or "")) : ][:200]
                ) if found else False
                issue = None
                if not found:
                    issue = f"Section header not detected — use plain '{canonical.title()}'"
                elif not readable:
                    issue = "Section appears inside a table or complex layout"

            state.sections.append(ATSSectionInfo(
                name=canonical.title(),
                found=found,
                readable=readable if found else False,
                issue=issue,
            ))

        # Penalty calculation
        high_count = sum(1 for i in state.issues if i.severity == "high")
        med_count  = sum(1 for i in state.issues if i.severity == "medium")
        low_count  = sum(1 for i in state.issues if i.severity == "low")
        penalty = high_count * 15 + med_count * 8 + low_count * 3
        unreadable_sections = sum(1 for s in state.sections if s.found and not s.readable)
        missing_sections    = sum(1 for s in state.sections if not s.found and s.name.lower() in ("experience", "skills", "education"))
        penalty += unreadable_sections * 10 + missing_sections * 5
        readability_score = max(0.0, 100.0 - penalty)

        warnings = [
            {"message": i.message, "severity": i.severity, "category": i.category}
            for i in state.issues
        ]
        tips = self._generate_tips(state, readability_score)

        return ATSReadabilityReport(
            readability_score=round(readability_score, 1),
            sections=state.sections,
            warnings=warnings,
            formatting_flags=state.flags,
            tips=tips,
        )

    # ── Private check helpers ──────────────────────────────────────────────────

    def _check_length(self, text: str, s: _ReadabilityState) -> None:
        if len(text) < 200:
            s.issues.append(ATSIssue("Resume text is very short", "high", "content"))

    def _check_special_chars(self, text: str, s: _ReadabilityState) -> None:
        if _SPECIAL_CHARS.search(text):
            s.issues.append(ATSIssue(
                "Special/decorative characters detected — ATS may garble them", "medium", "formatting"
            ))
            s.flags.append("special_characters")

    def _check_tables(self, text: str, s: _ReadabilityState) -> None:
        if _TABLE_MARKERS.search(text):
            s.issues.append(ATSIssue(
                "Table-like layout detected — ATS typically reads left-to-right and loses column data",
                "high", "layout"
            ))
            s.flags.append("tables_detected")

    def _check_images(self, text: str, s: _ReadabilityState) -> None:
        if _IMAGE_TAG.search(text):
            s.issues.append(ATSIssue(
                "Image placeholder found — ATS cannot parse images; remove photos/logos",
                "medium", "media"
            ))
            s.flags.append("images_detected")

    def _check_header_footer(self, text: str, s: _ReadabilityState) -> None:
        if _HEADER_FOOTER.search(text):
            s.issues.append(ATSIssue(
                "Running header/footer text detected — ATS often skips header/footer regions",
                "low", "layout"
            ))
            s.flags.append("header_footer")

    def _check_multi_column(self, text: str, s: _ReadabilityState) -> None:
        if _COLUMN_HINT.search(text):
            s.issues.append(ATSIssue(
                "Multi-column spacing detected — ATS reads linearly and may scramble columns",
                "high", "layout"
            ))
            s.flags.append("multi_column")

    def _check_font_markup(self, text: str, s: _ReadabilityState) -> None:
        if _FONT_TAGS.search(text):
            s.flags.append("inline_markup")
            # Not an error, just informational

    def _check_section_headers(self, text: str, s: _ReadabilityState) -> None:
        if len(_SECTION_RE.findall(text)) < 2:
            s.issues.append(ATSIssue(
                "Too few standard section headers — use plain text: Experience, Education, Skills",
                "medium", "structure"
            ))

    def _check_contact(self, text: str, s: _ReadabilityState) -> None:
        if not _EMAIL_RE.search(text):
            s.issues.append(ATSIssue("No email address found", "low", "contact"))
        if not _PHONE_RE.search(text):
            s.issues.append(ATSIssue("No phone number found", "low", "contact"))

    def _check_urls(self, text: str, s: _ReadabilityState) -> None:
        urls = _URL_RE.findall(text)
        if not urls:
            s.flags.append("no_urls")

    def _generate_tips(
        self,
        state: _ReadabilityState,
        score: float,
    ) -> List[str]:
        tips: List[str] = []
        flags = set(state.flags)

        if "tables_detected" in flags or "multi_column" in flags:
            tips.append("Use a single-column layout — tables and multi-column formats confuse ATS parsers")
        if "special_characters" in flags:
            tips.append("Replace bullet characters (•, ◆, etc.) with plain hyphens or asterisks")
        if "images_detected" in flags:
            tips.append("Remove photos and logos — ATS systems cannot read image content")
        if "header_footer" in flags:
            tips.append("Avoid running headers/footers; put your contact info in the main body")

        missing_critical = [
            s.name for s in state.sections
            if not s.found and s.name.lower() in ("experience", "skills", "education")
        ]
        if missing_critical:
            tips.append(f"Add standard section headers: {', '.join(missing_critical)}")

        if not _URL_RE.pattern and "no_urls" in flags:
            tips.append("Add a LinkedIn URL to boost visibility with ATS-integrated recruiter tools")

        if score >= 85:
            tips.append("Great formatting — your resume should parse cleanly through most ATS systems")
        elif score >= 60:
            tips.append("Fix the flagged issues to push your ATS readability above 85%")
        else:
            tips.append("Significant formatting issues — a plain-text overhaul is strongly recommended")

        return tips[:6]
