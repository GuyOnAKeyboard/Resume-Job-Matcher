from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from pathlib import Path
from util.pdf_extractor import extract_text_from_pdf, clean_resume_text
from llm_ai.llm import (
    extract_resume_data,
    extract_job_data,
    analyze_match
)
from util.matching import match_resume_to_job

app = FastAPI(
    title="Resume Job Matcher",
    description="API for matching resumes with job descriptions",
    version="1.0.0"
)


@app.get("/")
def home():
    return {
        "message": "Welcome to Resume Job Matcher API!"
    }

@app.get("/health")
def health():
    return {
        "status": "healthy"
    }

@app.post("/upload-details")
async def upload_details(
    resume: UploadFile = File(...),
    job_description: str = Form(...)
):
    allowed_extensions = {".pdf"}

    extension = Path(resume.filename or "").suffix.lower()

    if extension not in allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail="Only PDF are allowed"
        )

    if not job_description.strip():
        raise HTTPException(
            status_code=400,
            detail="Job description cannot be empty"
        )

    content = await resume.read()

    if not content:
        raise HTTPException(
            status_code=400,
            detail="Resume file is empty"
        )

    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail="Resume file must be smaller than 10 MB"
        )     

    raw_text = extract_text_from_pdf(content)
    cleaned_text = clean_resume_text(raw_text)

    resume_result = extract_resume_data(cleaned_text)
    job_result = extract_job_data(job_description)

    resume_data = resume_result["data"]
    job_data = job_result["data"]

    _, _, match_results = match_resume_to_job(
        resume_data,
        job_data
    )
    hard_skill_overlap = match_results["hard_skill_overlap"]
    match_analysis = analyze_match(
        matched_skills=hard_skill_overlap["matched_skills"],
        missing_skills=hard_skill_overlap["missing_skills"],
        cosine_similarities=match_results["cosine_similarities"],
        overall_match_score=match_results["overall_match_score"]
    )

    return {
        "success": True,
        "message": "Resume and Job Description received successfully",
        "data": {
            "filename": resume.filename,
            "file_type": extension,
            "file_size": len(content),
            "job_description": job_description,
            "hard_skill_overlap": hard_skill_overlap,
            "overall_match_score": match_results["overall_match_score"],
            "match_analysis": {
                "analysis": match_analysis["analysis"]
            },
            "llm_info": {
                "resume": {
                    "provider": resume_result["provider"],
                    "model": resume_result["model"]
                },
                "job_description": {
                    "provider": job_result["provider"],
                    "model": job_result["model"]
                },
                "match_analysis": {
                    "provider": match_analysis["provider"],
                    "model": match_analysis["model"]
                }
            }
        }
    }
