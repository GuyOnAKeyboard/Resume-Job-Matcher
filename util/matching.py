from llm_ai.resume_job_embeddings import (
    generate_job_embeddings,
    generate_resume_embeddings
)
from util.embedding_service import embedding_service


def match_resume_to_job(
    resume_data: dict,
    job_data: dict
) -> tuple[dict, dict, dict]:
    resume_embeddings = generate_resume_embeddings(resume_data)
    job_embeddings = generate_job_embeddings(job_data)

    cosine_similarities = {
        section: embedding_service.cosine_similarity(
            resume_embeddings[section],
            job_embeddings[section]
        )
        for section in resume_embeddings
        if section in job_embeddings
        and resume_embeddings[section]
        and job_embeddings[section]
    }

    hard_skill_overlap = embedding_service.calculate_hard_skill_overlap(
        resume_skills=resume_data.get("skills", []),
        required_skills=job_data.get("required_skills", [])
    )

    available_similarities = [
        max(0.0, min(1.0, cosine_similarities[section]))
        for section in cosine_similarities
    ]
    semantic_similarity = (
        sum(available_similarities) / len(available_similarities)
        if available_similarities
        else 0.0
    )
    skill_overlap = hard_skill_overlap["overlap_ratio"]
    overall_match_score = round(
        (semantic_similarity * 0.5 + skill_overlap * 0.5) * 100,
        2
    )

    return resume_embeddings, job_embeddings, {
        "cosine_similarities": cosine_similarities,
        "hard_skill_overlap": hard_skill_overlap,
        "overall_match_score": {
            "score_percentage": overall_match_score,
            "semantic_similarity_percentage": round(
                semantic_similarity * 100,
                2
            ),
            "hard_skill_overlap_percentage": hard_skill_overlap[
                "overlap_percentage"
            ],
            "weights": {
                "semantic_similarity": 50,
                "hard_skill_overlap": 50
            }
        }
    }
