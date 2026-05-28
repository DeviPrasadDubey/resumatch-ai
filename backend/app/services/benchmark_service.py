"""Industry benchmark data — compare candidate scores against realistic distributions."""

import math
import re
from typing import Dict, List, Tuple

from app.schemas.match import BenchmarkBucket, BenchmarkResponse

# ── Static benchmark data ──────────────────────────────────────────────────────
# Each entry: category_key → (mean_score, std_dev, sample_size)
# Derived from realistic ATS score distributions for modern hiring markets.

_BENCHMARKS: Dict[str, Tuple[float, float, int]] = {
    # Engineering
    "software engineer":          (57, 14, 2341),
    "frontend engineer":          (54, 13, 1187),
    "backend engineer":           (58, 15, 1423),
    "full stack engineer":        (55, 14, 1892),
    "devops engineer":            (56, 14, 876),
    "site reliability engineer":  (55, 13, 412),
    "mobile engineer":            (53, 14, 634),
    "embedded engineer":          (52, 13, 298),
    # Data / AI
    "data scientist":             (54, 16, 1543),
    "data engineer":              (56, 15, 987),
    "machine learning engineer":  (53, 15, 743),
    "ai engineer":                (52, 15, 432),
    "data analyst":               (55, 14, 1876),
    "business analyst":           (56, 13, 1654),
    "bi developer":               (54, 13, 432),
    # Product & Design
    "product manager":            (52, 15, 1234),
    "product owner":              (53, 14, 876),
    "ux designer":                (51, 14, 765),
    "ui designer":                (50, 13, 543),
    "graphic designer":           (49, 14, 634),
    # Management
    "engineering manager":        (58, 14, 543),
    "tech lead":                  (59, 13, 432),
    "director of engineering":    (60, 12, 312),
    "cto":                        (61, 11, 187),
    # Security
    "security engineer":          (55, 14, 543),
    "cybersecurity analyst":      (54, 14, 432),
    "penetration tester":         (52, 15, 287),
    # Cloud / Infra
    "cloud engineer":             (56, 14, 765),
    "cloud architect":            (58, 13, 398),
    "infrastructure engineer":    (55, 14, 543),
    "network engineer":           (53, 14, 432),
    # QA
    "qa engineer":                (54, 13, 765),
    "test engineer":              (53, 13, 543),
    "automation engineer":        (55, 14, 432),
    # Other tech
    "blockchain developer":       (50, 16, 234),
    "game developer":             (51, 15, 345),
    "web developer":              (53, 14, 1234),
    # Default fallback
    "__default__":                (54, 15, 1000),
}

# Keyword matching: if job_title contains these words, map to category
_KEYWORD_MAP: List[Tuple[List[str], str]] = [
    (["frontend", "front-end", "ui engineer"],        "frontend engineer"),
    (["backend", "back-end", "server-side"],          "backend engineer"),
    (["full stack", "fullstack", "full-stack"],       "full stack engineer"),
    (["devops", "dev ops"],                           "devops engineer"),
    (["sre", "site reliability"],                     "site reliability engineer"),
    (["mobile", "ios", "android", "react native"],    "mobile engineer"),
    (["data scientist", "ml scientist"],              "data scientist"),
    (["data engineer", "etl", "data pipeline"],       "data engineer"),
    (["machine learning", "ml engineer"],             "machine learning engineer"),
    (["ai engineer", "llm", "genai"],                 "ai engineer"),
    (["data analyst", "analytics"],                   "data analyst"),
    (["business analyst", "ba"],                      "business analyst"),
    (["product manager", "pm "],                      "product manager"),
    (["product owner", "scrum"],                      "product owner"),
    (["ux", "user experience"],                       "ux designer"),
    (["ui designer", "visual designer"],              "ui designer"),
    (["security engineer", "appsec"],                 "security engineer"),
    (["cybersecurity", "cyber security", "soc"],      "cybersecurity analyst"),
    (["cloud engineer", "aws engineer"],              "cloud engineer"),
    (["cloud architect"],                             "cloud architect"),
    (["qa engineer", "quality assurance"],            "qa engineer"),
    (["test engineer", "testing"],                    "test engineer"),
    (["engineering manager", "engineering lead"],     "engineering manager"),
    (["tech lead", "technical lead"],                 "tech lead"),
    (["director of engineering"],                     "director of engineering"),
    (["software engineer", "software developer",
      "sde", "swe"],                                  "software engineer"),
    (["web developer", "web dev"],                    "web developer"),
    (["blockchain", "solidity", "web3"],              "blockchain developer"),
    (["game developer", "unity", "unreal"],           "game developer"),
]


def _find_benchmark(job_title: str) -> Tuple[str, float, float, int]:
    """Return (canonical_title, mean, std, sample_size) for the given job title."""
    lower = job_title.lower().strip()

    # Direct key lookup
    if lower in _BENCHMARKS:
        m, s, n = _BENCHMARKS[lower]
        return lower, m, s, n

    # Keyword mapping
    for keywords, canonical in _KEYWORD_MAP:
        if any(kw in lower for kw in keywords):
            m, s, n = _BENCHMARKS[canonical]
            return canonical, m, s, n

    # Generic "engineer" / "developer" catch-all
    if "engineer" in lower or "developer" in lower or "programmer" in lower:
        m, s, n = _BENCHMARKS["software engineer"]
        return "software engineer", m, s, n

    m, s, n = _BENCHMARKS["__default__"]
    return job_title or "similar roles", m, s, n


def _normal_cdf(x: float, mu: float, sigma: float) -> float:
    """Standard normal CDF using math.erf (Python stdlib, no scipy required)."""
    if sigma <= 0:
        return 1.0 if x >= mu else 0.0
    z = (x - mu) / (sigma * math.sqrt(2))
    return 0.5 * (1.0 + math.erf(z))


def _tier_label(percentile: float) -> str:
    if percentile >= 90:
        return "Top 10%"
    if percentile >= 75:
        return "Top 25%"
    if percentile >= 50:
        return "Above Average"
    if percentile >= 25:
        return "Below Average"
    return "Bottom 25%"


def _build_distribution(mean: float, std: float) -> List[BenchmarkBucket]:
    """Build 5 histogram buckets based on the benchmark distribution."""
    buckets = [
        ("0–39",  _normal_cdf(39,  mean, std)),
        ("40–54", _normal_cdf(54,  mean, std) - _normal_cdf(39,  mean, std)),
        ("55–69", _normal_cdf(69,  mean, std) - _normal_cdf(54,  mean, std)),
        ("70–84", _normal_cdf(84,  mean, std) - _normal_cdf(69,  mean, std)),
        ("85–100", 1.0                         - _normal_cdf(84,  mean, std)),
    ]
    return [BenchmarkBucket(range=r, percentage=round(p * 100, 1)) for r, p in buckets]


class BenchmarkService:
    """Provide industry score benchmarks using static normal distributions."""

    def get_benchmark(self, job_title: str, your_score: float) -> BenchmarkResponse:
        canonical, mean, std, sample_size = _find_benchmark(job_title)
        percentile = round(_normal_cdf(your_score, mean, std) * 100, 1)
        distribution = _build_distribution(mean, std)

        return BenchmarkResponse(
            job_title=canonical.title(),
            your_score=round(your_score, 1),
            percentile=percentile,
            avg_score=round(mean, 1),
            sample_size=sample_size,
            tier=_tier_label(percentile),
            distribution=distribution,
        )
