from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from pathlib import Path

app = FastAPI(
    title="Resume Job Matcher",
    description="API for matching resumes with job descriptions",
    version="1.0.0"
)
TEMP_DIR = Path("temp")
TEMP_DIR.mkdir(exist_ok=True)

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

    resume_path = TEMP_DIR / "resume.pdf"
    resume_path.write_bytes(content)
    jd_path = TEMP_DIR / "job_description.txt"
    jd_path.write_text(job_description, encoding="utf-8")

    return {
        "success": True,
        "message": "Resume and Job Description received successfully",
        "data": {
            "filename": resume.filename,
            "file_type": extension,
            "file_size": len(content),
            "job_description": job_description
        }
    }