from __future__ import annotations

import logging
from typing import Protocol

from app.rag.config import EMBEDDING_MODEL_NAME, EMBEDDING_MODEL_VERSION

logger = logging.getLogger("finpath.rag.embeddings")

BGE_QUERY_PREFIX = "Represent this sentence for searching relevant passages: "


class EmbeddingProvider(Protocol):
    model_name: str
    model_version: str

    def embed_documents(self, texts: list[str]) -> list[list[float]]: ...

    def embed_query(self, query: str) -> list[float]: ...


class SentenceTransformerEmbeddingProvider:
    """Local Sentence-Transformers embedding provider with consistent L2 normalization."""

    def __init__(
        self,
        model_name: str = EMBEDDING_MODEL_NAME,
        model_version: str = EMBEDDING_MODEL_VERSION,
    ) -> None:
        self.model_name = model_name
        self.model_version = model_version
        self._model = None

    def _load(self):
        if self._model is None:
            from sentence_transformers import SentenceTransformer

            logger.info("Loading embedding model %s (v%s)...", self.model_name, self.model_version)
            self._model = SentenceTransformer(self.model_name)
        return self._model

    @property
    def dimension(self) -> int:
        model = self._load()
        return int(model.get_sentence_embedding_dimension())

    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        if not texts:
            return []
        model = self._load()
        vecs = model.encode(
            texts,
            batch_size=32,
            normalize_embeddings=True,
            show_progress_bar=False,
        )
        return [v.tolist() for v in vecs]

    def embed_query(self, query: str) -> list[float]:
        model = self._load()
        q = f"{BGE_QUERY_PREFIX}{query.strip()}" if "bge" in self.model_name.lower() else query.strip()
        vec = model.encode(
            [q],
            normalize_embeddings=True,
            show_progress_bar=False,
        )[0]
        return vec.tolist()


_default_provider: SentenceTransformerEmbeddingProvider | None = None


def get_embedding_provider() -> SentenceTransformerEmbeddingProvider:
    global _default_provider
    if _default_provider is None:
        _default_provider = SentenceTransformerEmbeddingProvider()
    return _default_provider
