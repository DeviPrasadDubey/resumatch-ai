"""Pydantic schemas for resume resources."""

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field


class ResumeBase(BaseModel):
    """Shared resume fields."""

    filename: str
    raw_text: str
    skills: List[str] = Field(default_factory=list)
    experience_years: Optional[float] = None
    education: Optional[str] = None
    contact_email: Optional[str] = None


class ResumeCreate(ResumeBase):
    """Payload for creating a resume record."""

    file_path: str


class ResumeResponse(ResumeBase):
    """Resume returned from API."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    file_path: str
    created_at: datetime

    @classmethod
    def from_orm_resume(cls, resume: object) -> "ResumeResponse":
        """Build response from ORM model with JSON-encoded skills."""
        import json

        data = resume.__dict__.copy()
        skills_raw = data.get("skills")
        if isinstance(skills_raw, str):
            try:
                data["skills"] = json.loads(skills_raw)
            except json.JSONDecodeError:
                data["skills"] = []
        elif skills_raw is None:
            data["skills"] = []
        return cls.model_validate(data)


class ResumeParseResponse(BaseModel):
    """Result of parsing an uploaded file."""

    text: str
    skills: List[str]
    experience_years: Optional[float] = None
    education: Optional[str] = None
    contact_email: Optional[str] = None
    sections: dict[str, str] = Field(default_factory=dict)
