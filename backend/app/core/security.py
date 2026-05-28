"""Optional API key authentication."""

from fastapi import HTTPException, Security, status
from fastapi.security import APIKeyHeader

from app.core.config import get_settings

api_key_header = APIKeyHeader(name="X-API-Key", auto_error=False)


async def verify_api_key(api_key: str | None = Security(api_key_header)) -> None:
    """
    Validate API key when configured.

    If API_KEY is empty in settings, authentication is disabled (dev mode).
    """
    settings = get_settings()
    if not settings.api_key:
        return

    if not api_key or api_key != settings.api_key:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing API key",
        )


async def optional_verify_api_key(
    api_key: str | None = Security(api_key_header),
) -> None:
    """Alias for verify_api_key — skips when API_KEY is unset."""
    await verify_api_key(api_key)
