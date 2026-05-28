"""Pydantic schemas for job description resources."""

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field


class JobCreate(BaseModel):
    """Create a job description."""

    title: str = Field(..., min_length=1, max_length=255)
    company: Optional[str] = Field(None, max_length=255)
    raw_text: str = Field(..., min_length=10)


class JobResponse(BaseModel):
    """Job description API response."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    company: Optional[str] = None
    raw_text: str
    required_skills: List[str] = Field(default_factory=list)
    created_at: datetime

    @classmethod
    def from_orm_job(cls, job: object) -> "JobResponse":
        """Build response from ORM with parsed skills list."""
        import json

        data = job.__dict__.copy()
        skills_raw = data.get("required_skills")
        if isinstance(skills_raw, str):
            try:
                data["required_skills"] = json.loads(skills_raw)
            except json.JSONDecodeError:
                data["required_skills"] = []
        elif skills_raw is None:
            data["required_skills"] = []
        return cls.model_validate(data)


class JobKeywordsResponse(BaseModel):
    """Extracted keywords from a job description."""

    keywords: List[str]
    top_phrases: List[str]
