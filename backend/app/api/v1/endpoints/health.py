from fastapi import APIRouter

from app.core.config import settings

router = APIRouter()


@router.get("/health", summary="Verificação de saúde da API")
def health_check() -> dict[str, str]:
    """Retorna o status operacional da API e o ambiente ativo."""
    return {
        "status": "ok",
        "service": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "environment": settings.ENVIRONMENT,
    }
