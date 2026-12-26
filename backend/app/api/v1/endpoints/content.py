from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.content import ContentItem, ContentType, ContentVersion
from app.schemas.content import ContentItemOut, ContentVersionOut
from app.schemas.user_data import ensure_utc

router = APIRouter()


@router.get(
    "/versions",
    response_model=list[ContentVersionOut],
    summary="Versões atuais dos módulos de conteúdo",
)
def list_content_versions(
    db: Session = Depends(get_db),
) -> list[ContentVersionOut]:
    """Retorna a versão atual de cada módulo para sincronização incremental no SQLite."""
    versions = db.scalars(
        select(ContentVersion).order_by(ContentVersion.module_type.asc())
    ).all()
    return [ContentVersionOut.model_validate(v) for v in versions]


@router.get(
    "/items",
    response_model=list[ContentItemOut],
    summary="Listar conteúdos clínicos",
)
def list_content_items(
    type: ContentType | None = Query(default=None, description="Tipo do conteúdo"),
    category: str | None = Query(default=None, description="Categoria clínica"),
    is_mvp: bool | None = Query(default=None, description="Filtrar itens do MVP"),
    updated_after: datetime | None = Query(
        default=None,
        description="Retorna itens atualizados após este timestamp UTC (sincronização incremental)",
    ),
    db: Session = Depends(get_db),
) -> list[ContentItemOut]:
    """Lista conteúdos clínicos ativos com filtros opcionais e suporte a delta sync."""
    stmt = select(ContentItem).where(ContentItem.is_active.is_(True))

    if type is not None:
        stmt = stmt.where(ContentItem.type == type.value)
    if category is not None:
        stmt = stmt.where(ContentItem.category == category)
    if is_mvp is not None:
        stmt = stmt.where(ContentItem.is_mvp.is_(is_mvp))
    if updated_after is not None:
        stmt = stmt.where(ContentItem.updated_at > ensure_utc(updated_after))

    stmt = stmt.order_by(ContentItem.title.asc())
    items = db.scalars(stmt).all()
    return [ContentItemOut.model_validate(item) for item in items]


@router.get(
    "/items/{slug}",
    response_model=ContentItemOut,
    summary="Detalhe de um item clínico por slug",
)
def get_content_item_by_slug(
    slug: str,
    db: Session = Depends(get_db),
) -> ContentItemOut:
    """Retorna os detalhes e o payload estruturado de uma calculadora ou escala."""
    item = db.scalar(
        select(ContentItem).where(
            ContentItem.slug == slug,
            ContentItem.is_active.is_(True),
        )
    )
    if item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conteúdo clínico não encontrado.",
        )
    return ContentItemOut.model_validate(item)
