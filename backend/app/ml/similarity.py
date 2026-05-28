"""Cosine similarity utilities."""

from typing import List

import numpy as np
from numpy.typing import NDArray


def cosine_similarity(a: NDArray[np.float32], b: NDArray[np.float32]) -> float:
    """
    Compute cosine similarity between two vectors.

    Assumes vectors may already be normalized; falls back to standard formula.
    """
    if a.size == 0 or b.size == 0:
        return 0.0

    dot = float(np.dot(a, b))
    norm_a = float(np.linalg.norm(a))
    norm_b = float(np.linalg.norm(b))
    if norm_a == 0.0 or norm_b == 0.0:
        return 0.0
    return dot / (norm_a * norm_b)


def batch_similarity(
    query: NDArray[np.float32],
    candidates: NDArray[np.float32],
) -> List[float]:
    """Compute similarity between query and each candidate row."""
    if candidates.size == 0:
        return []
    scores = candidates @ query
    return [float(s) for s in scores]
