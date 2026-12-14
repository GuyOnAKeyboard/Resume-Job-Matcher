
import os
import logging
from dotenv import load_dotenv

from langchain_ollama import ChatOllama
from langchain_google_genai import ChatGoogleGenerativeAI

from llm_ai.schema import ResumeData, JobDescriptionData


load_dotenv()

logger = logging.getLogger(__name__)

api_key = os.getenv("GOOGLE_API_KEY")
ollama_model = os.getenv("OLLAMA_MODEL", "qwen2.5:7b")
gemini_model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash-lite")

ollama_llm = ChatOllama(
    model=ollama_model,
    temperature=0
)

if api_key:
    llm = ChatGoogleGenerativeAI(
        model=gemini_model,
        temperature=0,
        google_api_key=api_key
    )
    use_gemini = True
else:
    llm = ollama_llm
    use_gemini = False


resume_parser = llm.with_structured_output(ResumeData)
job_parser = llm.with_structured_output(JobDescriptionData)

ollama_resume_parser = ollama_llm.with_structured_output(ResumeData)
ollama_job_parser = ollama_llm.with_structured_output(JobDescriptionData)


def invoke_with_fallback(gemini_parser, ollama_parser, prompt):

    global use_gemini

    if not use_gemini:
        return ollama_parser.invoke(prompt), "ollama", ollama_model

    try:
        result = gemini_parser.invoke(prompt)
        return result, "gemini", gemini_model

    except Exception as error:
        error_message = str(error).lower()

        status_code = (
            getattr(error, "status_code", None)
            or getattr(error, "code", None)
        )

        if (
            status_code == 429
            or "429" in error_message
            or "resource_exhausted" in error_message
            or "quota exceeded" in error_message
            or "rate limit" in error_message
        ):
            logger.warning("Gemini quota reached. Switching to Ollama.")

            use_gemini = False

            result = ollama_parser.invoke(prompt)

            return result, "ollama", ollama_model

        raise


def extract_resume_data(resume_text: str) -> dict:

    prompt = f"""
    You are an expert resume information extraction system.

    Extract structured information from the following resume.

    Instructions:
    - Extract only information supported by the resume.
    - Do not invent skills or experience.
    - Identify technical and soft skills.
    - Calculate total professional experience only when dates
      provide sufficient evidence.
    - If experience cannot be determined, return null.

    Resume:
    {resume_text}
    """

    result, provider, model = invoke_with_fallback(
        resume_parser,
        ollama_resume_parser,
        prompt
    )

    return {
        "provider": provider,
        "model": model,
        "data": result.model_dump()
    }


def extract_job_data(job_description: str) -> dict:

    prompt = f"""
    You are an expert job description information extraction system.

    Extract structured information from the following job description.

    Instructions:
    - Identify required and preferred skills separately.
    - Extract minimum years of experience if specified.
    - Identify the job title.
    - Extract responsibilities and qualifications.
    - Do not invent missing requirements.

    Job Description:
    {job_description}
    """

    result, provider, model = invoke_with_fallback(
        job_parser,
        ollama_job_parser,
        prompt
    )

    return {
        "provider": provider,
        "model": model,
        "data": result.model_dump()
    }
