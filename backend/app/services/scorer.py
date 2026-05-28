import re
from app.ml.keyword_extractor import keyword_extractor, TECH_SKILLS
from typing import Dict

class ATSScorer:

    def calculate_full_score(self, resume_text: str, jd_text: str, job_title: str = "") -> Dict:

        resume_lower = resume_text.lower()
        jd_lower = jd_text.lower()

        kw_result = keyword_extractor.extract_tfidf_keywords(resume_text, jd_text)
        # Required keywords come from JD extraction (normalized unique set)
        total_jd_kw = kw_result.get("jd_keywords", []) or []
        required_kw_set = {str(k).strip().lower() for k in total_jd_kw if str(k).strip()}

        # Only count keywords as "matched" if they are in the required JD keyword set
        matched_required_kw = sorted([k for k in required_kw_set if k in resume_lower])
        missing_required_kw = sorted([k for k in required_kw_set if k not in resume_lower])

        # Use safe scorer (caps at 100) over required set only
        keyword_score = keyword_extractor.get_keyword_match_score(matched_required_kw, list(required_kw_set))

        resume_skills = [s for s in TECH_SKILLS if s in resume_lower]
        jd_skills = [s for s in TECH_SKILLS if s in jd_lower]
        matched_skills = [s for s in resume_skills if s in jd_skills]
        missing_skills = [s for s in jd_skills if s not in resume_skills]
        skills_score = min(100.0, (len(matched_skills) / max(len(jd_skills), 1)) * 100)

        resume_years = self._extract_years(resume_text)
        required_years = self._extract_required_years(jd_text)
        if required_years == 0:
            experience_score = 75.0
        elif resume_years >= required_years:
            experience_score = 100.0
        elif resume_years >= required_years * 0.7:
            experience_score = 75.0
        elif resume_years >= required_years * 0.5:
            experience_score = 50.0
        else:
            experience_score = 30.0

        edu_keywords = ["b.tech","b.e","bsc","msc","m.tech","mba","phd","bachelor","master","degree","engineering","computer science"]
        jd_edu = [e for e in edu_keywords if e in jd_lower]
        education_score = 90.0 if not jd_edu else (100.0 if any(e in resume_lower for e in jd_edu) else 60.0)

        common_words = set(resume_lower.split()) & set(jd_lower.split())
        total_words = set(jd_lower.split())
        semantic_score = min((len(common_words) / max(len(total_words), 1)) * 200, 100)

        # Overall should be a logical aggregate of the primary sub-metrics.
        # Keep it simple + bounded: Keyword + Skills + Experience only.
        overall = (
            keyword_score    * 0.45 +
            skills_score     * 0.35 +
            experience_score * 0.20
        )
        overall = round(min(100.0, max(0.0, overall)), 1)

        strengths, weaknesses, recommendations = self._generate_feedback(
            overall, keyword_score, skills_score, matched_skills, missing_skills,
            matched_required_kw, missing_required_kw, resume_years, required_years
        )

        radar_data = [
            {"subject": "Technical",    "resume": round(skills_score),    "required": 90},
            {"subject": "Keywords",     "resume": round(keyword_score),   "required": 85},
            {"subject": "Experience",   "resume": round(experience_score),"required": 80},
            {"subject": "Education",    "resume": round(education_score), "required": 85},
            {"subject": "Semantic Fit", "resume": round(semantic_score),  "required": 75},
        ]

        return {
            "overall_score":      overall,
            "keyword_score":      round(keyword_score, 1),
            "skills_score":       round(skills_score, 1),
            "semantic_score":     round(semantic_score, 1),
            "experience_score":   round(experience_score, 1),
            "education_score":    round(education_score, 1),
            "matched_keywords":   matched_required_kw,
            "missing_keywords":   missing_required_kw,
            "matched_skills":     matched_skills,
            "missing_skills":     missing_skills[:10],
            "strengths":          strengths,
            "weaknesses":         weaknesses,
            "recommendations":    recommendations,
            "radar_data":         radar_data,
            "resume_years_exp":   resume_years,
            "required_years_exp": required_years,
        }

    def _extract_years(self, text: str) -> float:
        match = re.search(r'(\d+)\+?\s*years?\s*(of\s*)?(experience|exp)', text.lower())
        if match:
            return float(match.group(1))
        dates = re.findall(r'\b(20\d{2}|19\d{2})\b', text)
        if len(dates) >= 2:
            dates = sorted([int(d) for d in dates])
            return float(dates[-1] - dates[0])
        return 1.0

    def _extract_required_years(self, jd_text: str) -> float:
        patterns = [
            r'(\d+)\+?\s*years?\s*(of\s*)?(experience|exp)',
            r'minimum\s*(\d+)\s*years?',
            r'at\s*least\s*(\d+)\s*years?',
        ]
        for p in patterns:
            match = re.search(p, jd_text.lower())
            if match:
                nums = re.findall(r'\d+', match.group())
                if nums:
                    return float(nums[0])
        return 0.0

    def _generate_feedback(self, overall, kw_score, skills_score,
                           matched_skills, missing_skills,
                           matched_kw, missing_kw,
                           resume_years, required_years) -> tuple:
        strengths = []
        weaknesses = []
        recommendations = []

        if skills_score >= 70:
            strengths.append(f"Strong technical skills match — {len(matched_skills)} relevant skills found")
        if kw_score >= 65:
            strengths.append(f"Good keyword alignment with {len(matched_kw)} JD keywords present")
        if resume_years >= required_years and required_years > 0:
            strengths.append(f"Experience level meets job requirement ({resume_years:.0f} years)")
        if len(matched_kw) >= 10:
            strengths.append("Resume shows strong domain knowledge alignment")
        if not strengths:
            strengths.append("Resume has relevant educational background")
            strengths.append("Core skills partially match the role")

        if missing_skills:
            weaknesses.append(f"Missing {len(missing_skills)} key technical skills: {', '.join(missing_skills[:3])}")
        if kw_score < 60:
            weaknesses.append(f"{len(missing_kw)} important JD keywords not found in resume")
        if resume_years < required_years and required_years > 0:
            weaknesses.append(f"Experience gap: {required_years:.0f} years required, {resume_years:.0f} found")
        if overall < 60:
            weaknesses.append("Overall resume-to-job alignment needs significant improvement")
        if not weaknesses:
            weaknesses.append("Minor keyword gaps exist — small optimizations needed")

        priority = 1
        for skill in missing_skills[:3]:
            recommendations.append({
                "priority": priority,
                "action": f"Add '{skill}' to your Skills section or mention in experience bullets",
                "impact": "high"
            })
            priority += 1
        for kw in missing_kw[:3]:
            recommendations.append({
                "priority": priority,
                "action": f"Include keyword '{kw}' naturally in your experience descriptions",
                "impact": "medium"
            })
            priority += 1
        recommendations.append({
            "priority": priority,
            "action": "Quantify achievements with numbers (%, $, time saved) in experience section",
            "impact": "high"
        })

        return strengths[:3], weaknesses[:3], recommendations[:6]

ats_scorer = ATSScorer()
