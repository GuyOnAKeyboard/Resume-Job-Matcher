
from sentence_transformers import SentenceTransformer
import numpy as np


class EmbeddingService:

    def __init__(self):
        self.model = SentenceTransformer(
            "sentence-transformers/all-MiniLM-L6-v2"
        )

    def generate_embedding(self, text: str) -> list[float]:

        if not text or not text.strip():
            return []

        embedding = self.model.encode(
            text,
            normalize_embeddings=True
        )

        return embedding.tolist()

    def generate_embeddings(
        self,
        texts: list[str]
    ) -> list[list[float]]:

        valid_texts = [
            text.strip() for text in texts
            if text and text.strip()
        ]

        if not valid_texts:
            return []

        embeddings = self.model.encode(
            valid_texts,
            normalize_embeddings=True,
            batch_size=32
        )

        return embeddings.tolist()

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


embedding_service = EmbeddingService()
