
from pydantic import BaseModel, Field
from typing import Optional


class ResumeData(BaseModel):
    skills: list[str] = Field(
        description="Technical and soft skills mentioned in the resume"
    )

    years_of_experience: Optional[float] = Field(
        default=None,
        description="Total professional work experience in years. Do not guess."
    )

    job_titles: list[str] = Field(
        description="Previous and current professional job titles"
    )

    experience_summary: str = Field(
        description="Brief summary of the candidate's professional experience"
    )


class JobDescriptionData(BaseModel):
    required_skills: list[str] = Field(
        description="Skills explicitly required for the job"
    )

    preferred_skills: list[str] = Field(
        description="Skills mentioned as preferred or optional"
    )

    minimum_years_experience: Optional[float] = Field(
        default=None,
        description="Minimum years of experience required"
    )

    job_title: Optional[str] = Field(
        default=None,
        description="Job title mentioned in the description"
    )

    responsibilities: list[str] = Field(
        description="Main responsibilities of the position"
    )

    requirements: list[str] = Field(
        description="Education, qualifications and other job requirements"
    )


class MatchAnalysis(BaseModel):
    overall_assessment: str = Field(
        description="Qualitatively explain the match score without repeating numeric values"
    )

    semantic_similarity_analysis: str = Field(
        description="Qualitatively explain semantic alignment without cosine values or percentages"
    )

    strengths: list[str] = Field(
        description="Evidence-based strengths from matched skills and semantic alignment"
    )

    skill_gaps: list[str] = Field(
        description="Required skills that are missing, based only on the provided list"
    )

    suggestions: list[str] = Field(
        description="Practical suggestions grounded in the missing skills and match data"
    )
