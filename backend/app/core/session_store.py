"""
Redis-backed session/cache store with transparent in-memory fallback.

Usage
-----
session_id = session_store.save(data)
data       = session_store.load(session_id)

session_store.save_analysis(cache_key, result_dict, ttl=3600)
result     = session_store.load_analysis(cache_key)
"""

import json
import uuid
from typing import Any, Dict, Optional

_SESSION_TTL = 3600  # 1 hour

# Thread-safe dict used when Redis is unavailable (development / CI)
_mem: Dict[str, str] = {}


def _get_redis():
    """Return a connected Redis client or None."""
    try:
        import redis as _r
        from app.core.config import get_settings
        client = _r.from_url(get_settings().redis_url, socket_connect_timeout=1)
        client.ping()
        return client
    except Exception:
        return None


# ── Session helpers ────────────────────────────────────────────────────────────

def save(data: Dict[str, Any], ttl: int = _SESSION_TTL) -> str:
    """Persist *data* under a fresh UUID key and return that key."""
    session_id = uuid.uuid4().hex
    _write(f"sess:{session_id}", data, ttl)
    return session_id


def load(session_id: str) -> Optional[Dict[str, Any]]:
    """Return stored data or None if not found / expired."""
    return _read(f"sess:{session_id}")


# ── Analysis cache helpers ─────────────────────────────────────────────────────

def save_analysis(key: str, data: Dict[str, Any], ttl: int = _SESSION_TTL) -> None:
    _write(f"analysis:{key}", data, ttl)


def load_analysis(key: str) -> Optional[Dict[str, Any]]:
    return _read(f"analysis:{key}")


# ── Internal ───────────────────────────────────────────────────────────────────

def _write(key: str, data: Dict[str, Any], ttl: int) -> None:
    serialized = json.dumps(data, default=str)
    r = _get_redis()
    if r is not None:
        r.setex(key, ttl, serialized)
    else:
        _mem[key] = serialized


def _read(key: str) -> Optional[Dict[str, Any]]:
    r = _get_redis()
    raw: Optional[str] = None
    if r is not None:
        val = r.get(key)
        raw = val.decode() if isinstance(val, bytes) else val
    else:
        raw = _mem.get(key)
    return json.loads(raw) if raw else None
