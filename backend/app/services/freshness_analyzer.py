"""Resume freshness analysis — detect outdated terms and overused buzzwords."""

import re
from typing import List, Tuple

from app.schemas.match import FreshnessResponse, OutdatedTerm

# ── Outdated term → modern equivalent ─────────────────────────────────────────
# Format: (outdated_pattern, modern_equivalent)
_OUTDATED: List[Tuple[str, str]] = [
    # Office suites
    ("microsoft office",   "Microsoft 365 / Google Workspace"),
    ("ms office",          "Microsoft 365"),
    ("ms word",            "Microsoft Word (365)"),
    ("ms excel",           "Excel / Google Sheets"),
    ("ms powerpoint",      "PowerPoint / Google Slides"),
    ("lotus notes",        "Microsoft Teams / Slack"),
    # Version control (old)
    ("cvs",                "Git / GitHub"),
    ("subversion",         "Git"),
    ("svn",                "Git"),
    ("tfs",                "Azure DevOps"),
    # Deprecated web tech
    ("jquery",             "React / Vue / Vanilla JS"),
    ("adobe flash",        "HTML5 / CSS3 animations"),
    ("internet explorer",  "Modern browsers (Chrome, Edge)"),
    ("xml configuration",  "YAML / JSON configuration"),
    ("soap web service",   "REST API / GraphQL"),
    ("struts",             "Spring Boot / FastAPI"),
    ("hibernate",          "SQLAlchemy / Hibernate ORM"),
    # Legacy languages / platforms
    ("cobol",              "Python / Java (unless fintech/mainframe)"),
    ("fortran",            "Python / Julia (unless HPC/scientific)"),
    ("visual basic 6",     "Python / C# / VB.NET"),
    ("vb6",                "Python / C# / VB.NET"),
    ("classic asp",        "Node.js / Django / FastAPI"),
    ("objective-c",        "Swift / SwiftUI"),
    ("silverlight",        "React / Angular / Vue"),
    # BI / Analytics (old)
    ("crystal reports",    "Power BI / Tableau / Looker"),
    ("cognos",             "Power BI / Looker / Tableau"),
    ("sap crystal",        "Power BI / SAP Analytics Cloud"),
    # Data/Cloud (showing age)
    ("hadoop mapreduce",   "Apache Spark / Databricks"),
    ("mapreduce",          "Apache Spark / Flink"),
    ("pig latin",          "PySpark / dbt"),
    ("hive",               "dbt / Databricks SQL / BigQuery"),
    ("windows xp",         "Windows 11"),
    ("windows server 2003","Windows Server 2022"),
    # Deployment (old)
    ("ftp deployment",     "CI/CD pipelines (GitHub Actions, Jenkins)"),
    ("manual deployment",  "CI/CD pipelines"),
    ("ant build",          "Maven / Gradle / Make"),
    # Design
    ("adobe photoshop",    "Figma (if design context)"),
    ("ms visio",           "Lucidchart / Miro / draw.io"),
]

# ── Buzzwords recruiter ATS flags ──────────────────────────────────────────────
_BUZZWORDS: List[str] = [
    # Vague personality claims
    "synergy", "synergize", "leverage", "leveraging", "paradigm shift",
    "thought leader", "guru", "ninja", "rockstar", "wizard", "evangelist",
    "passionate about", "extremely passionate", "dynamic", "motivated individual",
    "results-driven", "results-oriented", "fast learner", "quick learner",
    "hard worker", "hardworking", "detail-oriented", "proactive self-starter",
    "go-getter", "team player", "people person", "self-motivated",
    # Weak/passive verb phrases
    "responsible for", "duties included", "duties include", "worked on",
    "helped with", "assisted in", "assisted with", "participated in",
    "involved in", "familiar with", "exposure to",
    # Filler buzzwords
    "cutting-edge", "innovative solution", "best practices",
    "strategic thinker", "big picture", "value-add", "game changer",
    "disruptive", "world-class", "next-generation", "state-of-the-art",
    "bleeding edge",
]

# Modern equivalents for common suggestions
_MODERN_SWAP = {
    "responsible for":     "Led / Owned / Managed / Delivered",
    "helped with":         "Contributed to / Enabled",
    "worked on":           "Built / Developed / Implemented",
    "familiar with":       "Experienced in / Proficient in",
    "passionate about":    "Specialise in / Focus on",
    "synergy":             "Cross-team collaboration",
    "leverage":            "Use / Utilise / Apply",
    "thought leader":      "Subject Matter Expert (SME)",
    "fast learner":        "Quickly adopted [specific tech] within [timeframe]",
    "detail-oriented":     "Reduced errors by X% / Maintained X% accuracy",
    "team player":         "Collaborated with X-member cross-functional team",
}


def _normalize(text: str) -> str:
    return re.sub(r"\s+", " ", text.lower().strip())


class FreshnessAnalyzer:
    """Detect outdated terminology and overused buzzwords in resume text."""

    def analyze(self, resume_text: str, job_description: str = "") -> FreshnessResponse:
        """Return a FreshnessResponse with score, outdated terms, and buzzwords."""
        text_lower = _normalize(resume_text)
        job_lower = _normalize(job_description)

        # If the job expects "modern Office", avoid flagging legacy Office terms
        # unless the job context actually calls it out.
        office_expected = bool(
            re.search(r"(office\s*365|microsoft\s*365|m365|o365)", job_lower, re.IGNORECASE)
        )

        office_outdated_only: List[str] = [
            "microsoft office",
            "ms office",
            "ms word",
            "ms excel",
            "ms powerpoint",
            "lotus notes",
        ]

        # Detect outdated terms
        found_outdated: List[OutdatedTerm] = []
        for pattern, modern in _OUTDATED:
            pattern_lower = pattern.lower().strip()
            if pattern_lower in office_outdated_only and not office_expected:
                continue

            # Word-boundary search (allow spaces, hyphens)
            rx = re.compile(
                r"(?<![a-z0-9])" + re.escape(pattern) + r"(?![a-z0-9])",
                re.IGNORECASE,
            )
            if rx.search(text_lower):
                found_outdated.append(OutdatedTerm(term=pattern, modern_equivalent=modern))

        # Detect buzzwords
        found_buzzwords: List[str] = []
        for bw in _BUZZWORDS:
            rx = re.compile(
                r"(?<![a-z])" + re.escape(bw) + r"(?![a-z])",
                re.IGNORECASE,
            )
            if rx.search(text_lower) and bw not in found_buzzwords:
                found_buzzwords.append(bw)

        # Score: start at 100, penalise findings
        penalty = len(found_outdated) * 8 + len(found_buzzwords) * 4
        score = max(0.0, 100.0 - penalty)

        # Suggestions
        suggestions = self._build_suggestions(found_outdated, found_buzzwords)

        return FreshnessResponse(
            freshness_score=round(score, 1),
            outdated_terms=found_outdated[:15],
            overused_buzzwords=found_buzzwords[:15],
            modern_suggestions=suggestions[:8],
        )

    def _build_suggestions(
        self,
        outdated: List[OutdatedTerm],
        buzzwords: List[str],
    ) -> List[str]:
        suggestions: List[str] = []

        for item in outdated[:5]:
            suggestions.append(
                f"Replace '{item.term}' → {item.modern_equivalent}"
            )
        for bw in buzzwords[:5]:
            modern = _MODERN_SWAP.get(bw.lower())
            if modern:
                suggestions.append(f"Swap '{bw}' → {modern}")
            else:
                suggestions.append(
                    f"Remove '{bw}' — back it with a quantified achievement instead"
                )

        if not outdated and not buzzwords:
            suggestions.append(
                "Terminology looks modern — ensure skills are up-to-date with current job listings"
            )

        return suggestions
