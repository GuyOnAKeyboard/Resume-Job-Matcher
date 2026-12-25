from sentence_transformers import SentenceTransformer
import numpy as np
import torch


class EmbeddingService:

    def __init__(self):
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        print(f"Loading model on: {self.device}")
        self.model = SentenceTransformer(
            "sentence-transformers/all-MiniLM-L6-v2", device=self.device
        )

    def generate_embedding(self, text: str) -> list[float]:

        if not text or not text.strip():
            return []

        embedding = self.model.encode(
            text,
            normalize_embeddings=True
        )

        return embedding.tolist()

    def cosine_similarity(
        self,
        embedding1: list[float],
        embedding2: list[float]
    ) -> float:

        if not embedding1 or not embedding2:
            return 0.0

        return float(
            np.dot(
                np.array(embedding1),
                np.array(embedding2)
            )
        )

    def calculate_hard_skill_overlap(
        self,
        resume_skills: list[str],
        required_skills: list[str]
    ) -> dict:
            if not required_skills:
                return {
                    "overlap_ratio": 1.0,
                    "overlap_percentage": 100.0,
                    "matched_skills": [],
                    "missing_skills": []
                }

            # Normalize to lowercase and strip whitespace for accurate comparison
            resume_set = {skill.strip().lower() for skill in resume_skills if skill.strip()}
        
            matched = []
            missing = []

            for req in required_skills:
                clean_req = req.strip()
                if not clean_req:
                    continue
                if clean_req.lower() in resume_set:
                    matched.append(clean_req)
                else:
                    missing.append(clean_req)

            total_required = len(matched) + len(missing)
            ratio = len(matched) / total_required if total_required > 0 else 0.0

            return {
                "overlap_ratio": round(ratio, 4),
                "overlap_percentage": round(ratio * 100, 2),
                "matched_skills": matched,
                "missing_skills": missing
            }


embedding_service = EmbeddingService()
