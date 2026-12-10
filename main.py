from fastapi import FastAPI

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