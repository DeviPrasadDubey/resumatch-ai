"""Professional 6-page PDF report generator using ReportLab."""

import io
import json
import math
from datetime import datetime
from typing import Any, Dict, List, Optional

from reportlab.graphics.charts.spider import SpiderChart
from reportlab.graphics.shapes import Drawing
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    HRFlowable,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

# ── Brand colours ──────────────────────────────────────────────────────────────
_BRAND    = colors.HexColor("#0f172a")   # dark navy
_ACCENT   = colors.HexColor("#06b6d4")   # cyan
_SUCCESS  = colors.HexColor("#16a34a")   # green
_DANGER   = colors.HexColor("#dc2626")   # red
_WARN     = colors.HexColor("#d97706")   # amber
_LIGHT    = colors.HexColor("#f1f5f9")   # slate-100
_MID      = colors.HexColor("#94a3b8")   # slate-400
_WHITE    = colors.white

W, H = letter


# ── Style helpers ──────────────────────────────────────────────────────────────

def _styles():
    base = getSampleStyleSheet()
    defs = {
        "cover_title": ParagraphStyle(
            "cover_title", fontSize=32, textColor=_WHITE,
            fontName="Helvetica-Bold", spaceAfter=6, alignment=TA_CENTER,
        ),
        "cover_sub": ParagraphStyle(
            "cover_sub", fontSize=14, textColor=_ACCENT,
            fontName="Helvetica-Bold", spaceAfter=4, alignment=TA_CENTER,
        ),
        "cover_meta": ParagraphStyle(
            "cover_meta", fontSize=11, textColor=colors.HexColor("#cbd5e1"),
            fontName="Helvetica", spaceAfter=4, alignment=TA_CENTER,
        ),
        "score_big": ParagraphStyle(
            "score_big", fontSize=64, textColor=_ACCENT,
            fontName="Helvetica-Bold", alignment=TA_CENTER, spaceAfter=0,
        ),
        "section_h": ParagraphStyle(
            "section_h", fontSize=16, textColor=_BRAND,
            fontName="Helvetica-Bold", spaceBefore=12, spaceAfter=6,
        ),
        "sub_h": ParagraphStyle(
            "sub_h", fontSize=12, textColor=_BRAND,
            fontName="Helvetica-Bold", spaceBefore=8, spaceAfter=4,
        ),
        "body": ParagraphStyle(
            "body", fontSize=10, textColor=_BRAND,
            fontName="Helvetica", leading=14, spaceAfter=4,
        ),
        "small": ParagraphStyle(
            "small", fontSize=8, textColor=_MID,
            fontName="Helvetica", leading=11,
        ),
        "tag_green": ParagraphStyle(
            "tag_green", fontSize=9, textColor=_SUCCESS,
            fontName="Helvetica-Bold",
        ),
        "tag_red": ParagraphStyle(
            "tag_red", fontSize=9, textColor=_DANGER,
            fontName="Helvetica-Bold",
        ),
    }
    base._s.update(defs)  # type: ignore[attr-defined]
    return base, defs


# ── Score colour ───────────────────────────────────────────────────────────────

def _score_colour(score: float) -> colors.Color:
    if score >= 75:
        return _SUCCESS
    if score >= 55:
        return _WARN
    return _DANGER


def _score_label(score: float) -> str:
    if score >= 80:
        return "Excellent"
    if score >= 65:
        return "Good"
    if score >= 50:
        return "Fair"
    return "Needs Work"


# ── Bar flowable ───────────────────────────────────────────────────────────────

def _score_bar_table(label: str, score: float, max_w: float = 4.0) -> Table:
    """Return a 2-column table: label | filled bar + score."""
    filled = max(0.0, min(1.0, score / 100)) * max_w * inch
    empty  = max_w * inch - filled

    bar_data = [[
        # Filled segment
        Table([[""]], colWidths=[filled], rowHeights=[14],
              style=TableStyle([
                  ("BACKGROUND", (0, 0), (-1, -1), _score_colour(score)),
                  ("LINEABOVE",  (0, 0), (-1, -1), 0, _score_colour(score)),
              ])),
        # Empty segment
        Table([[""]], colWidths=[empty], rowHeights=[14],
              style=TableStyle([
                  ("BACKGROUND", (0, 0), (-1, -1), _LIGHT),
              ])),
    ]]
    bar = Table(bar_data, colWidths=[filled, empty], rowHeights=[14])

    outer = Table(
        [[Paragraph(label, ParagraphStyle("bl", fontSize=10, fontName="Helvetica",
                                          textColor=_BRAND, leading=14)),
          bar,
          Paragraph(f"<b>{score:.0f}</b>", ParagraphStyle("sc", fontSize=10,
                                                           fontName="Helvetica-Bold",
                                                           textColor=_score_colour(score),
                                                           alignment=TA_RIGHT))]],
        colWidths=[1.8 * inch, max_w * inch, 0.5 * inch],
    )
    outer.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "MIDDLE")]))
    return outer


# ── Radar chart ───────────────────────────────────────────────────────────────

def _radar_chart(radar_data: Dict[str, float]) -> Drawing:
    """Build a spider/radar chart from radar_data dict."""
    keys = list(radar_data.keys())
    vals = [radar_data[k] for k in keys]

    drawing = Drawing(300, 220)
    chart = SpiderChart()
    chart.x, chart.y = 50, 20
    chart.width, chart.height = 200, 180

    chart.data = [vals]
    chart.labels = keys
    chart.strands[0].fillColor   = colors.Color(0.024, 0.714, 0.831, alpha=0.25)
    chart.strands[0].strokeColor = _ACCENT
    chart.strands[0].strokeWidth = 2

    chart.strandLabels[0, 0].fontSize = 8
    chart.spokes.strokeColor = _MID
    chart.spokeLabels.fontSize = 8
    chart.spokeLabels.fillColor = _BRAND

    drawing.add(chart)
    return drawing


# ── Keyword table ─────────────────────────────────────────────────────────────

def _kw_table(matched: List[Any], missing: List[Any]) -> Table:
    """Two-column table: matched keywords (green) | missing keywords (red)."""
    def _cell(items, colour):
        chunks = []
        for item in items[:20]:
            kw = item.get("keyword", item) if isinstance(item, dict) else item
            rel = item.get("relevance", "") if isinstance(item, dict) else ""
            rel_tag = f" <font size='7' color='grey'>({rel})</font>" if rel else ""
            chunks.append(f"• {kw}{rel_tag}")
        return Paragraph("<br/>".join(chunks) or "<i>None</i>",
                         ParagraphStyle("kw", fontSize=9, textColor=colour,
                                        fontName="Helvetica", leading=13))

    data = [[
        Paragraph("<b>Matched Keywords</b>",
                  ParagraphStyle("mh", fontSize=11, fontName="Helvetica-Bold",
                                 textColor=_SUCCESS)),
        Paragraph("<b>Missing Keywords</b>",
                  ParagraphStyle("mh2", fontSize=11, fontName="Helvetica-Bold",
                                 textColor=_DANGER)),
    ], [
        _cell(matched, _SUCCESS),
        _cell(missing, _DANGER),
    ]]

    t = Table(data, colWidths=[3.2 * inch, 3.2 * inch])
    t.setStyle(TableStyle([
        ("BACKGROUND",  (0, 0), (0, 0), colors.Color(0.086, 0.639, 0.290, 0.08)),
        ("BACKGROUND",  (1, 0), (1, 0), colors.Color(0.863, 0.149, 0.149, 0.08)),
        ("BACKGROUND",  (0, 1), (0, 1), colors.Color(0.086, 0.639, 0.290, 0.04)),
        ("BACKGROUND",  (1, 1), (1, 1), colors.Color(0.863, 0.149, 0.149, 0.04)),
        ("BOX",         (0, 0), (-1, -1), 1, _LIGHT),
        ("INNERGRID",   (0, 0), (-1, -1), 0.5, _LIGHT),
        ("VALIGN",      (0, 0), (-1, -1), "TOP"),
        ("TOPPADDING",  (0, 0), (-1, -1), 8),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
    ]))
    return t


# ── Page header/footer callback ───────────────────────────────────────────────

class _HeaderFooter:
    def __init__(self, job_title: str) -> None:
        self.job_title = job_title

    def __call__(self, canvas, doc):
        canvas.saveState()

        # Header bar
        canvas.setFillColor(_BRAND)
        canvas.rect(0, H - 0.45 * inch, W, 0.45 * inch, fill=1, stroke=0)
        canvas.setFillColor(_ACCENT)
        canvas.setFont("Helvetica-Bold", 10)
        canvas.drawString(0.5 * inch, H - 0.3 * inch, "ResuMatch AI")
        canvas.setFillColor(_WHITE)
        canvas.setFont("Helvetica", 9)
        canvas.drawRightString(W - 0.5 * inch, H - 0.3 * inch,
                               self.job_title or "ATS Analysis Report")

        # Footer
        canvas.setFillColor(_MID)
        canvas.setFont("Helvetica", 8)
        ts = datetime.utcnow().strftime("%Y-%m-%d %H:%M UTC")
        canvas.drawString(0.5 * inch, 0.3 * inch,
                          f"Generated {ts} · Confidential")
        canvas.drawRightString(W - 0.5 * inch, 0.3 * inch,
                               f"Page {doc.page}")

        canvas.restoreState()


# ── ReportGenerator ────────────────────────────────────────────────────────────

class ReportGenerator:
    """
    Build a professional 6-page ATS analysis PDF report.

    Pages
    -----
    1 — Cover: title, candidate name, job title, date, overall score
    2 — Score Summary: visual bars for all sub-scores + radar chart
    3 — Keyword Analysis: matched vs. missing keyword table
    4 — Skill Gap Analysis: matched / missing / priority skills
    5 — AI Recommendations: strengths, weaknesses, action items
    6 — Detailed Insights: section-by-section feedback
    """

    def generate_pdf(
        self,
        analysis_result: Dict[str, Any],
        resume_text: str,
        job_title: str,
        ai_summary: str = "",
    ) -> bytes:
        """Build the PDF and return raw bytes."""
        buf = io.BytesIO()
        _, S = _styles()

        doc = SimpleDocTemplate(
            buf,
            pagesize=letter,
            rightMargin=0.65 * inch,
            leftMargin=0.65 * inch,
            topMargin=0.85 * inch,
            bottomMargin=0.7 * inch,
        )
        hf = _HeaderFooter(job_title)

        # ── Extract fields ────────────────────────────────────────────────────
        overall     = float(analysis_result.get("overall_score",   0))
        kw_score    = float(analysis_result.get("keyword_score",   0))
        sem_score   = float(analysis_result.get("semantic_score",  0))
        ski_score   = float(analysis_result.get("skills_score",    0))
        exp_score   = float(analysis_result.get("experience_score", 0))
        edu_score   = float(analysis_result.get("education_score", 0))
        matched_kw  = analysis_result.get("matched_keywords",  [])
        missing_kw  = analysis_result.get("missing_keywords",  [])
        matched_ski = analysis_result.get("matched_skills",    [])
        missing_ski = analysis_result.get("missing_skills",    [])
        strengths   = analysis_result.get("strengths",         [])
        weaknesses  = analysis_result.get("weaknesses",        [])
        recs        = analysis_result.get("recommendations",   [])
        radar_data  = analysis_result.get("radar_data",        {})
        proc_time   = float(analysis_result.get("processing_time", 0))

        # Candidate name heuristic: first non-empty line
        candidate_name = ""
        for line in resume_text.splitlines():
            stripped = line.strip()
            if stripped and len(stripped.split()) <= 5:
                candidate_name = stripped
                break

        story = []
        story += self._page1_cover(S, candidate_name, job_title, overall, ai_summary)
        story += self._page2_scores(S, overall, kw_score, sem_score, ski_score,
                                    exp_score, edu_score, radar_data, proc_time)
        story += self._page3_keywords(S, matched_kw, missing_kw)
        story += self._page4_skills(S, matched_ski, missing_ski)
        story += self._page5_recommendations(S, strengths, weaknesses, recs)
        story += self._page6_insights(S, analysis_result)

        doc.build(story, onFirstPage=hf, onLaterPages=hf)
        buf.seek(0)
        return buf.read()

    # ── Page builders ──────────────────────────────────────────────────────────

    def _page1_cover(self, S, candidate_name, job_title, overall, ai_summary):
        elems = []

        # Dark cover background via a full-width dark table
        cover_data = [[Paragraph(
            f"<b>ResuMatch AI</b><br/>"
            f"<font size='14' color='#06b6d4'>ATS Analysis Report</font>",
            ParagraphStyle("ct", fontSize=28, textColor=_WHITE,
                           fontName="Helvetica-Bold", alignment=TA_CENTER, leading=38),
        )]]
        cov = Table(cover_data, colWidths=[7.2 * inch])
        cov.setStyle(TableStyle([
            ("BACKGROUND",    (0, 0), (-1, -1), _BRAND),
            ("TOPPADDING",    (0, 0), (-1, -1), 40),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 40),
            ("ALIGN",         (0, 0), (-1, -1), "CENTER"),
        ]))
        elems.append(cov)
        elems.append(Spacer(1, 0.3 * inch))

        # Meta info
        if candidate_name:
            elems.append(Paragraph(
                f"<b>Candidate:</b>  {candidate_name}", S["sub_h"]
            ))
        if job_title:
            elems.append(Paragraph(
                f"<b>Position:</b>  {job_title}", S["sub_h"]
            ))
        elems.append(Paragraph(
            f"<b>Date:</b>  {datetime.utcnow().strftime('%B %d, %Y')}", S["sub_h"]
        ))
        elems.append(Spacer(1, 0.25 * inch))
        elems.append(HRFlowable(width="100%", thickness=1, color=_ACCENT))
        elems.append(Spacer(1, 0.2 * inch))

        # Big score
        elems.append(Paragraph("Overall ATS Score", S["section_h"]))
        elems.append(Paragraph(
            f"<font color='{_score_colour(overall).hexval()}'>"
            f"<b>{overall:.0f}</b></font>",
            ParagraphStyle("bigsc", fontSize=72, fontName="Helvetica-Bold",
                           alignment=TA_CENTER),
        ))
        elems.append(Paragraph(
            _score_label(overall),
            ParagraphStyle("lbl", fontSize=14, textColor=_score_colour(overall),
                           fontName="Helvetica-Bold", alignment=TA_CENTER),
        ))
        elems.append(Spacer(1, 0.25 * inch))

        # AI summary (or fallback)
        summary_text = ai_summary or (
            f"This resume achieved an overall ATS match score of {overall:.0f}/100 "
            f"against the target position. "
            f"{'Strong keyword coverage and semantic alignment suggest a good fit.'  if overall >= 70 else 'Key gaps in keyword coverage and technical skills require attention before applying.'}"
        )
        elems.append(Paragraph("Executive Summary", S["section_h"]))
        elems.append(Paragraph(summary_text, S["body"]))
        elems.append(PageBreak())
        return elems

    def _page2_scores(self, S, overall, kw, sem, ski, exp, edu, radar_data, proc_time):
        elems = [Paragraph("Score Summary", S["section_h"])]

        # Sub-score bars
        sub_scores = [
            ("Overall Match",      overall),
            ("Keyword Match",      kw),
            ("Semantic Similarity", sem),
            ("Skills Match",       ski),
            ("Experience Fit",     exp),
            ("Education Match",    edu),
        ]
        for label, score in sub_scores:
            elems.append(_score_bar_table(label, score))
            elems.append(Spacer(1, 4))

        elems.append(Spacer(1, 0.15 * inch))

        # Score interpretation table
        interp_data = [
            [Paragraph("<b>Score Range</b>", S["body"]),
             Paragraph("<b>Interpretation</b>", S["body"])],
            ["80–100", "Excellent — strong candidate, submit application"],
            ["65–79",  "Good — minor gaps, consider tailoring further"],
            ["50–64",  "Fair — significant gaps, optimise before applying"],
            ["0–49",   "Needs Work — major keyword and skills gaps"],
        ]
        interp = Table(interp_data, colWidths=[1.5 * inch, 5 * inch])
        interp.setStyle(TableStyle([
            ("BACKGROUND",  (0, 0), (-1, 0), _BRAND),
            ("TEXTCOLOR",   (0, 0), (-1, 0), _WHITE),
            ("FONTNAME",    (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE",    (0, 0), (-1, -1), 9),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [_WHITE, _LIGHT]),
            ("GRID",        (0, 0), (-1, -1), 0.5, _LIGHT),
            ("TOPPADDING",  (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ]))
        elems.append(interp)
        elems.append(Spacer(1, 0.2 * inch))

        # Radar chart
        if radar_data:
            try:
                elems.append(Paragraph("Score Radar", S["sub_h"]))
                elems.append(_radar_chart(radar_data))
            except Exception:
                pass  # Skip chart on render error

        if proc_time:
            elems.append(Spacer(1, 0.1 * inch))
            elems.append(Paragraph(
                f"Analysis completed in {proc_time:.2f} s", S["small"]
            ))

        elems.append(PageBreak())
        return elems

    def _page3_keywords(self, S, matched_kw, missing_kw):
        elems = [Paragraph("Keyword Analysis", S["section_h"])]

        total = len(matched_kw) + len(missing_kw)
        pct   = round(len(matched_kw) / total * 100) if total else 0
        elems.append(Paragraph(
            f"Found <b>{len(matched_kw)}</b> of <b>{total}</b> job keywords "
            f"in your resume — <b>{pct}% coverage</b>.", S["body"]
        ))
        elems.append(Spacer(1, 0.12 * inch))
        elems.append(_kw_table(matched_kw, missing_kw))

        # Missing by relevance
        high_miss = [
            (k.get("keyword", k) if isinstance(k, dict) else k)
            for k in missing_kw
            if (k.get("relevance") if isinstance(k, dict) else "") == "high"
        ]
        if high_miss:
            elems.append(Spacer(1, 0.15 * inch))
            elems.append(Paragraph("High-Priority Missing Keywords", S["sub_h"]))
            elems.append(Paragraph(
                "These terms appear prominently in the JD and are absent from your resume:",
                S["body"],
            ))
            kw_text = " · ".join(f"<b>{k}</b>" for k in high_miss[:12])
            elems.append(Paragraph(
                kw_text,
                ParagraphStyle("hp", fontSize=10, textColor=_DANGER,
                               fontName="Helvetica", leading=16),
            ))

        elems.append(PageBreak())
        return elems

    def _page4_skills(self, S, matched_ski, missing_ski):
        elems = [Paragraph("Skill Gap Analysis", S["section_h"])]

        # Matched skills
        elems.append(Paragraph("Matched Skills", S["sub_h"]))
        if matched_ski:
            rows = [matched_ski[i:i+3] for i in range(0, min(len(matched_ski), 30), 3)]
            skill_data = [
                [Paragraph(f"<font color='#16a34a'>✓</font> {s}",
                           ParagraphStyle("sk", fontSize=9, fontName="Helvetica",
                                          textColor=_BRAND))
                 for s in row + [""] * (3 - len(row))]
                for row in rows
            ]
            st = Table(skill_data, colWidths=[2.3 * inch] * 3)
            st.setStyle(TableStyle([
                ("VALIGN",       (0, 0), (-1, -1), "MIDDLE"),
                ("TOPPADDING",   (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                ("ROWBACKGROUNDS", (0, 0), (-1, -1),
                 [colors.Color(0.086, 0.639, 0.290, 0.05), _WHITE]),
            ]))
            elems.append(st)
        else:
            elems.append(Paragraph("No matched skills detected.", S["body"]))

        elems.append(Spacer(1, 0.2 * inch))

        # Missing skills
        elems.append(Paragraph("Missing Skills", S["sub_h"]))
        if missing_ski:
            rows = [missing_ski[i:i+3] for i in range(0, min(len(missing_ski), 30), 3)]
            skill_data = [
                [Paragraph(f"<font color='#dc2626'>✗</font> {s}",
                           ParagraphStyle("sk2", fontSize=9, fontName="Helvetica",
                                          textColor=_BRAND))
                 for s in row + [""] * (3 - len(row))]
                for row in rows
            ]
            st = Table(skill_data, colWidths=[2.3 * inch] * 3)
            st.setStyle(TableStyle([
                ("VALIGN",       (0, 0), (-1, -1), "MIDDLE"),
                ("TOPPADDING",   (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                ("ROWBACKGROUNDS", (0, 0), (-1, -1),
                 [colors.Color(0.863, 0.149, 0.149, 0.05), _WHITE]),
            ]))
            elems.append(st)
        else:
            elems.append(Paragraph("No skill gaps detected.", S["body"]))

        elems.append(Spacer(1, 0.2 * inch))

        # Priority order to learn
        if missing_ski:
            elems.append(Paragraph(
                "Recommended Skills to Add / Learn (Priority Order)", S["sub_h"]
            ))
            for i, skill in enumerate(missing_ski[:8], 1):
                elems.append(Paragraph(
                    f"<b>{i}.</b>  {skill}", S["body"]
                ))

        elems.append(PageBreak())
        return elems

    def _page5_recommendations(self, S, strengths, weaknesses, recs):
        elems = [Paragraph("AI Recommendations", S["section_h"])]

        # Strengths
        elems.append(Paragraph("Top Strengths", S["sub_h"]))
        for s in (strengths or ["No strengths data"])[:3]:
            elems.append(Paragraph(
                f"<font color='#16a34a'><b>+</b></font>  {s}", S["body"]
            ))
        elems.append(Spacer(1, 0.15 * inch))

        # Weaknesses
        elems.append(Paragraph("Key Weaknesses", S["sub_h"]))
        for w in (weaknesses or ["No weakness data"])[:3]:
            elems.append(Paragraph(
                f"<font color='#dc2626'><b>–</b></font>  {w}", S["body"]
            ))
        elems.append(Spacer(1, 0.2 * inch))
        elems.append(HRFlowable(width="100%", thickness=0.5, color=_LIGHT))
        elems.append(Spacer(1, 0.15 * inch))

        # Priority action items
        elems.append(Paragraph("5 Priority Action Items", S["sub_h"]))
        if recs:
            for item in recs[:5]:
                if isinstance(item, dict):
                    priority = item.get("priority", "")
                    action   = item.get("action", "")
                    impact   = item.get("impact", "medium")
                else:
                    priority, action, impact = "", str(item), "medium"

                impact_col = (
                    _DANGER if impact == "high"
                    else (_WARN if impact == "medium" else _MID)
                )
                elems.append(Table(
                    [[Paragraph(
                        f"<b>{priority}.</b>  {action}",
                        ParagraphStyle("ac", fontSize=10, fontName="Helvetica",
                                       textColor=_BRAND, leading=14),
                     ),
                      Paragraph(
                        f"<b>{impact.upper()}</b>",
                        ParagraphStyle("im", fontSize=8, fontName="Helvetica-Bold",
                                       textColor=impact_col, alignment=TA_RIGHT),
                     )]],
                    colWidths=[5.8 * inch, 0.9 * inch],
                    style=TableStyle([
                        ("VALIGN",       (0, 0), (-1, -1), "MIDDLE"),
                        ("TOPPADDING",   (0, 0), (-1, -1), 6),
                        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                        ("LEFTPADDING",  (0, 0), (0, -1), 10),
                        ("BACKGROUND",   (0, 0), (-1, -1), _LIGHT),
                        ("LINEBELOW",    (0, 0), (-1, -1), 1, _WHITE),
                    ]),
                ))
                elems.append(Spacer(1, 3))
        else:
            elems.append(Paragraph("No recommendations available.", S["body"]))

        elems.append(PageBreak())
        return elems

    def _page6_insights(self, S, analysis_result):
        elems = [Paragraph("Detailed Insights", S["section_h"])]

        # Section-by-section feedback (from AI or radar data)
        radar_data = analysis_result.get("radar_data", {})
        if radar_data:
            elems.append(Paragraph("Score Breakdown Details", S["sub_h"]))
            rows = [["Dimension", "Score", "Interpretation"]]
            for dim, score in radar_data.items():
                rows.append([dim, f"{score:.0f}/100", _score_label(float(score))])
            detail_t = Table(rows, colWidths=[2 * inch, 1.2 * inch, 3.5 * inch])
            detail_t.setStyle(TableStyle([
                ("BACKGROUND",  (0, 0), (-1, 0), _BRAND),
                ("TEXTCOLOR",   (0, 0), (-1, 0), _WHITE),
                ("FONTNAME",    (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE",    (0, 0), (-1, -1), 9),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [_WHITE, _LIGHT]),
                ("GRID",        (0, 0), (-1, -1), 0.5, _LIGHT),
                ("TOPPADDING",  (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
                ("LEFTPADDING", (0, 0), (-1, -1), 8),
            ]))
            elems.append(detail_t)
            elems.append(Spacer(1, 0.2 * inch))

        # All recommendations (full list)
        recs = analysis_result.get("recommendations", [])
        if recs:
            elems.append(Paragraph("All Recommendations", S["sub_h"]))
            for item in recs:
                if isinstance(item, dict):
                    p     = item.get("priority", "")
                    action = item.get("action", "")
                    impact = item.get("impact", "")
                    elems.append(Paragraph(
                        f"<b>[{p}]</b> {action} "
                        f"<font size='8' color='grey'>[{impact}]</font>",
                        S["body"],
                    ))
                else:
                    elems.append(Paragraph(f"• {item}", S["body"]))

        elems.append(Spacer(1, 0.25 * inch))
        elems.append(HRFlowable(width="100%", thickness=0.5, color=_LIGHT))
        elems.append(Spacer(1, 0.1 * inch))
        elems.append(Paragraph(
            "Report generated by ResuMatch AI · For personal career use only.",
            S["small"],
        ))
        return elems

    # ── Legacy compat method (used by old report route) ────────────────────────

    def generate_match_report(
        self,
        candidate_name: str,
        job_title: str,
        company: Optional[str],
        scores: Any,
        matched_keywords: List[str],
        missing_keywords: List[str],
        suggestions: List[str],
    ) -> bytes:
        """Backward-compat wrapper for the old DB-backed report route."""
        analysis = {
            "overall_score":    getattr(scores, "overall", 0),
            "keyword_score":    getattr(scores, "keyword",  0),
            "semantic_score":   getattr(scores, "semantic", 0),
            "skills_score":     0,
            "experience_score": 0,
            "education_score":  0,
            "matched_keywords": [{"keyword": k} for k in matched_keywords],
            "missing_keywords": [{"keyword": k} for k in missing_keywords],
            "matched_skills":   [],
            "missing_skills":   [],
            "strengths":        [],
            "weaknesses":       [],
            "recommendations":  [{"priority": i + 1, "action": s, "impact": "medium"}
                                 for i, s in enumerate(suggestions)],
            "radar_data":       {
                "Overall":   getattr(scores, "overall",  0),
                "Keyword":   getattr(scores, "keyword",  0),
                "Semantic":  getattr(scores, "semantic", 0),
                "ATS":       getattr(scores, "ats",      0),
            },
        }
        resume_text = f"{candidate_name}\n\n{' '.join(matched_keywords)}"
        return self.generate_pdf(analysis, resume_text, job_title)

    @staticmethod
    def parse_json_list(value: Optional[str]) -> List[str]:
        if not value:
            return []
        try:
            data = json.loads(value)
            return data if isinstance(data, list) else []
        except json.JSONDecodeError:
            return []


# Backward-compat alias
ReportGeneratorService = ReportGenerator
