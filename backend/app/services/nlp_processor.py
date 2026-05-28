"""NLP processing: chunking, keyword extraction, text preparation."""

from typing import Generator, List

from app.ml.keyword_extractor import (
    extract_skill_keywords,
    extract_tfidf_keywords,
    merge_keywords,
)


class NLPProcessor:
    """Natural language processing utilities for resumes and jobs."""

    DEFAULT_CHUNK_SIZE = 800
    DEFAULT_CHUNK_OVERLAP = 100

    def extract_resume_keywords(self, resume_text: str, job_text: str = "") -> List[str]:
        """Extract keywords from resume with optional job context for TF-IDF."""
        skill_kw = extract_skill_keywords(resume_text)
        documents = [resume_text]
        if job_text.strip():
            documents.append(job_text)
        tfidf_kw = extract_tfidf_keywords(documents, top_n=20, target_index=0)
        return merge_keywords(skill_kw, tfidf_kw, limit=35)

    def extract_job_keywords(self, job_text: str, resume_text: str = "") -> List[str]:
        """Extract keywords from job description."""
        skill_kw = extract_skill_keywords(job_text)
        documents = [job_text]
        if resume_text.strip():
            documents.append(resume_text)
        tfidf_kw = extract_tfidf_keywords(documents, top_n=30, target_index=0)
        return merge_keywords(skill_kw, tfidf_kw, limit=40)

    def chunk_text(
        self,
        text: str,
        chunk_size: int | None = None,
        overlap: int | None = None,
    ) -> Generator[str, None, None]:
        """
        Split text into overlapping chunks for LLM context windows.

        Yields chunks of approximately chunk_size characters.
        """
        size = chunk_size or self.DEFAULT_CHUNK_SIZE
        ov = overlap or self.DEFAULT_CHUNK_OVERLAP
        if not text:
            return

        start = 0
        length = len(text)
        while start < length:
            end = min(start + size, length)
            chunk = text[start:end].strip()
            if chunk:
                yield chunk
            if end >= length:
                break
            start = end - ov

    def summarize_skills_gap(
        self,
        resume_skills: List[str],
        job_keywords: List[str],
    ) -> tuple[List[str], List[str], List[str]]:
        """
        Compute matched, missing keywords and skill gaps.

        Returns:
            (matched, missing, skill_gaps)
        """
        resume_set = {s.lower() for s in resume_skills}
        job_set = {k.lower() for k in job_keywords}

        matched = sorted(job_set & resume_set)
        missing = sorted(job_set - resume_set)

        skill_gaps = [
            kw for kw in missing
            if len(kw) > 2 and not kw.isdigit()
        ][:15]

        return matched, missing, skill_gaps
