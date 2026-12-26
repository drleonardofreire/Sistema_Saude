import logging

from app.core.config import settings

logger = logging.getLogger(__name__)


def init_monitoring() -> None:
    """Inicializa Sentry no back-end se SENTRY_DSN estiver configurado."""
    dsn = settings.SENTRY_DSN.strip()
    if not dsn:
        logger.info(
            "SENTRY_DSN não configurado; erros serão registrados apenas no log local."
        )
        return

    try:
        import sentry_sdk  # type: ignore[import-not-found]

        sentry_sdk.init(
            dsn=dsn,
            environment=settings.ENVIRONMENT,
            traces_sample_rate=0.2,
        )
        logger.info("Sentry inicializado para ambiente '%s'.", settings.ENVIRONMENT)
    except ImportError:
        logger.warning(
            "SENTRY_DSN definido, mas o pacote sentry-sdk não está instalado."
        )
