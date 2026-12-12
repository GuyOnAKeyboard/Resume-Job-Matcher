
import fitz
import re


def extract_text_from_pdf(pdf_bytes: bytes) -> str:
    """
    Extract text from a PDF resume using PDF bytes.
    """

    extracted_text = []

    with fitz.open(stream=pdf_bytes, filetype="pdf") as doc:
        for page in doc:
            text = page.get_text("text")
            extracted_text.append(text)

    return "\n".join(extracted_text)


def clean_resume_text(text: str) -> str:
    """
    Clean extracted resume text.
    """

    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n+", "\n", text)
    text = re.sub(r"[^\w\s@.,()/+\-:#%]", "", text)
    text = text.strip()

    return text
