from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from pathlib import Path
from util.pdf_extractor import extract_text_from_pdf, clean_resume_text
from llm_ai.llm import (
    extract_resume_data,
    extract_job_data
)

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
    
    resume_data = extract_resume_data(cleaned_text)

    job_data = extract_job_data(job_description)

    return {
        "success": True,
        "message": "Resume and Job Description received successfully",
        "data": {
            "filename": resume.filename,
            "file_type": extension,
            "file_size": len(content),
            "job_description": job_description,
            "structured_data":{
                "resume_data":resume_data,
                "job_data":job_data
            }
        }
    }