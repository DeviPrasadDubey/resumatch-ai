"""Sentence-transformer embedding engine with Redis cache and singleton pattern."""

import hashlib
from functools import lru_cache
from typing import List

import numpy as np
from numpy.typing import NDArray

from app.core.config import get_settings
from app.core.logging import get_logger

logger = get_logger(__name__)

_CACHE_TTL = 86_400  # 24 h


# ── Model singleton ────────────────────────────────────────────────────────────

@lru_cache(maxsize=1)
def _load_model():
    """Load the sentence-transformer model once per process."""
    from sentence_transformers import SentenceTransformer
    settings = get_settings()
    logger.info("Loading embedding model: %s", settings.embedding_model)
    return SentenceTransformer(settings.embedding_model)


# ── Redis helper ───────────────────────────────────────────────────────────────

def _get_redis():
    """Lazy Redis client; returns None if Redis is unavailable."""
    try:
        import redis as redis_lib
        settings = get_settings()
        client = redis_lib.from_url(settings.redis_url, socket_connect_timeout=1)
        client.ping()
        return client
    except Exception:
        return None


# ── EmbeddingEngine ────────────────────────────────────────────────────────────

class EmbeddingEngine:
    """
    Semantic embedding engine backed by sentence-transformers.

    Caches individual text embeddings in Redis (SHA-256 key, 24 h TTL).
    The underlying model is loaded exactly once (process-level singleton).
    """

    def __init__(self) -> None:
        self._redis = _get_redis()

    # ── Public interface ───────────────────────────────────────────────────────

    def get_embedding(self, text: str) -> NDArray[np.float32]:
        """
        Encode *text* to a normalized L2 embedding vector.
        Result is cached in Redis using SHA-256(text) as key.
        """
        key = "embed:" + hashlib.sha256(text.encode("utf-8")).hexdigest()

        if self._redis is not None:
            try:
                cached = self._redis.get(key)
                if cached:
                    return np.frombuffer(cached, dtype=np.float32)
            except Exception:
                pass  # Redis unavailable — continue to live encode

        model = _load_model()
        vec: NDArray[np.float32] = model.encode(
            text,
            convert_to_numpy=True,
            normalize_embeddings=True,
            show_progress_bar=False,
        )
        vec = np.asarray(vec, dtype=np.float32)

        if self._redis is not None:
            try:
                self._redis.setex(key, _CACHE_TTL, vec.tobytes())
            except Exception:
                pass

        return vec

    def cosine_similarity(
        self,
        vec1: NDArray[np.float32],
        vec2: NDArray[np.float32],
    ) -> float:
        """
        Cosine similarity between two vectors, clamped to [0.0, 1.0].
        Handles already-normalised vectors efficiently.
        """
        if vec1.size == 0 or vec2.size == 0:
            return 0.0
        dot = float(np.dot(vec1, vec2))
        n1 = float(np.linalg.norm(vec1))
        n2 = float(np.linalg.norm(vec2))
        if n1 == 0.0 or n2 == 0.0:
            return 0.0
        return max(0.0, min(1.0, dot / (n1 * n2)))

    def semantic_match_score(self, resume_text: str, jd_text: str) -> float:
        """
        End-to-end semantic similarity between resume and job description.
        Returns float in [0.0, 1.0].
        """
        return self.cosine_similarity(
            self.get_embedding(resume_text[:8000]),
            self.get_embedding(jd_text[:8000]),
        )

    # ── Batch helpers ──────────────────────────────────────────────────────────

    def encode_batch(self, texts: List[str]) -> NDArray[np.float32]:
        """Encode a list of texts. Batch path skips per-item caching."""
        if not texts:
            return np.array([], dtype=np.float32).reshape(0, 0)
        model = _load_model()
        result = model.encode(
            texts,
            convert_to_numpy=True,
            normalize_embeddings=True,
            show_progress_bar=False,
        )
        return np.asarray(result, dtype=np.float32)


# ── Process-level singleton ────────────────────────────────────────────────────

@lru_cache(maxsize=1)
def get_embedding_engine() -> EmbeddingEngine:
    """Return the process-wide EmbeddingEngine singleton."""
    return EmbeddingEngine()


# ── Backward-compat wrapper (used by MatcherService) ──────────────────────────

class EmbeddingService:
    """
    Thin backward-compatible wrapper over EmbeddingEngine.
    Existing code that imports EmbeddingService continues to work unchanged.
    """

    def encode(self, texts: List[str]) -> NDArray[np.float32]:
        return get_embedding_engine().encode_batch(texts)

    def encode_single(self, text: str) -> NDArray[np.float32]:
        return get_embedding_engine().get_embedding(text)
