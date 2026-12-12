
from langchain_ollama import ChatOllama

from llm_ai.schema import ResumeData, JobDescriptionData


llm = ChatOllama(
    model="qwen2.5:1.5b",
    temperature=0
)


resume_parser = llm.with_structured_output(ResumeData)

job_parser = llm.with_structured_output(JobDescriptionData)


def extract_resume_data(resume_text: str) -> ResumeData:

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

    return resume_parser.invoke(prompt).model_dump()


def extract_job_data(job_description: str) -> JobDescriptionData:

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

    return job_parser.invoke(prompt).model_dump()
