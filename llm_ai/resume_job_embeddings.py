
from util.embedding_service import embedding_service


def generate_resume_embeddings(resume_data: dict) -> dict:

    sections = {
        "skills": " ".join(resume_data.get("skills", [])),
        "experience": resume_data.get("experience_summary", ""),
        "job_title": " ".join(resume_data.get("job_titles", []))
    }

    return {
        section: embedding_service.generate_embedding(text)
        for section, text in sections.items()
    }


def generate_job_embeddings(job_data: dict) -> dict:

    sections = {
        "skills": " ".join(
            job_data.get("required_skills", [])
            + job_data.get("preferred_skills", [])
        ),
        "experience": " ".join(
            job_data.get("responsibilities", [])
            + job_data.get("requirements", [])
        ),
        "job_title": job_data.get("job_title") or ""
    }

    return {
        section: embedding_service.generate_embedding(text)
        for section, text in sections.items()
    }
