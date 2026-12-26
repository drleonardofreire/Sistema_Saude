import uuid
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.db.session import get_db
from app.models.content import ContentItem
from app.models.user import User
from app.models.user_data import Favorite, UserProgress
from app.schemas.user_data import (
    FavoriteOut,
    FavoriteUpsert,
    ProgressOut,
    ProgressUpsert,
    SyncRequest,
    SyncResponse,
    ensure_utc,
)

router = APIRouter()


def _upsert_favorite_lww(
    db: Session,
    user_id: uuid.UUID,
    content_item_id: uuid.UUID,
    is_deleted: bool,
    incoming_updated_at: datetime,
) -> Favorite:
    """Aplica regra last-write-wins para favorito com soft delete."""
    fav = db.scalar(
        select(Favorite).where(
            Favorite.user_id == user_id,
            Favorite.content_item_id == content_item_id,
        )
    )
    if fav is None:
        fav = Favorite(
            user_id=user_id,
            content_item_id=content_item_id,
            is_deleted=is_deleted,
            updated_at=incoming_updated_at,
        )
        db.add(fav)
        return fav

    if incoming_updated_at >= ensure_utc(fav.updated_at):
        fav.is_deleted = is_deleted
        fav.updated_at = incoming_updated_at
    return fav


def _upsert_progress_lww(
    db: Session,
    user_id: uuid.UUID,
    content_item_id: uuid.UUID,
    last_result: dict[str, Any] | None,
    accessed_at: datetime,
    incoming_updated_at: datetime,
) -> UserProgress:
    """Aplica regra last-write-wins para histórico/progresso do usuário."""
    progress = db.scalar(
        select(UserProgress).where(
            UserProgress.user_id == user_id,
            UserProgress.content_item_id == content_item_id,
        )
    )
    if progress is None:
        progress = UserProgress(
            user_id=user_id,
            content_item_id=content_item_id,
            last_result=last_result,
            accessed_at=accessed_at,
            updated_at=incoming_updated_at,
        )
        db.add(progress)
        return progress

    if incoming_updated_at >= ensure_utc(progress.updated_at):
        progress.last_result = last_result
        progress.accessed_at = accessed_at
        progress.updated_at = incoming_updated_at
    return progress


def _ensure_content_exists(db: Session, content_item_id: uuid.UUID) -> None:
    exists = db.scalar(
        select(ContentItem.id).where(ContentItem.id == content_item_id)
    )
    if exists is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conteúdo clínico não encontrado.",
        )


@router.get(
    "/user-data/favorites",
    response_model=list[FavoriteOut],
    summary="Listar favoritos do usuário",
)
def list_favorites(
    include_deleted: bool = Query(
        default=False,
        description="Incluir registros com soft delete (is_deleted=true)",
    ),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[FavoriteOut]:
    """Lista os favoritos do usuário autenticado."""
    stmt = select(Favorite).where(Favorite.user_id == current_user.id)
    if not include_deleted:
        stmt = stmt.where(Favorite.is_deleted.is_(False))
    stmt = stmt.order_by(Favorite.updated_at.desc())
    items = db.scalars(stmt).all()
    return [FavoriteOut.model_validate(item) for item in items]


@router.put(
    "/user-data/favorites/{content_item_id}",
    response_model=FavoriteOut,
    summary="Marcar ou desmarcar favorito (soft delete)",
)
def upsert_favorite(
    content_item_id: uuid.UUID,
    payload: FavoriteUpsert,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> FavoriteOut:
    """Cria ou atualiza um favorito usando regra last-write-wins."""
    _ensure_content_exists(db, content_item_id)
    updated_at = payload.updated_at or datetime.now(timezone.utc)
    fav = _upsert_favorite_lww(
        db=db,
        user_id=current_user.id,
        content_item_id=content_item_id,
        is_deleted=payload.is_deleted,
        incoming_updated_at=updated_at,
    )
    db.commit()
    db.refresh(fav)
    return FavoriteOut.model_validate(fav)


@router.get(
    "/user-data/progress",
    response_model=list[ProgressOut],
    summary="Listar histórico/progresso do usuário",
)
def list_progress(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ProgressOut]:
    """Lista o histórico recente do usuário ordenado pelo acesso mais recente."""
    stmt = (
        select(UserProgress)
        .where(UserProgress.user_id == current_user.id)
        .order_by(UserProgress.accessed_at.desc())
    )
    items = db.scalars(stmt).all()
    return [ProgressOut.model_validate(item) for item in items]


@router.put(
    "/user-data/progress/{content_item_id}",
    response_model=ProgressOut,
    summary="Registrar acesso e resultado em um item",
)
def upsert_progress(
    content_item_id: uuid.UUID,
    payload: ProgressUpsert,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProgressOut:
    """Cria ou atualiza o progresso de uso aplicando last-write-wins."""
    _ensure_content_exists(db, content_item_id)
    now = datetime.now(timezone.utc)
    accessed_at = payload.accessed_at or now
    updated_at = payload.updated_at or now

    progress = _upsert_progress_lww(
        db=db,
        user_id=current_user.id,
        content_item_id=content_item_id,
        last_result=payload.last_result,
        accessed_at=accessed_at,
        incoming_updated_at=updated_at,
    )
    db.commit()
    db.refresh(progress)
    return ProgressOut.model_validate(progress)


@router.post(
    "/sync",
    response_model=SyncResponse,
    summary="Sincronização offline-first em lote (last-write-wins)",
)
def sync_user_data(
    payload: SyncRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SyncResponse:
    """Recebe a fila offline de favoritos e progresso, aplica LWW e devolve estado consolidado."""
    requested_ids = {item.content_item_id for item in payload.favorites} | {
        item.content_item_id for item in payload.progress
    }

    valid_content_ids: set[uuid.UUID] = set()
    if requested_ids:
        valid_content_ids = set(
            db.scalars(
                select(ContentItem.id).where(ContentItem.id.in_(requested_ids))
            ).all()
        )

    for fav_item in payload.favorites:
        if fav_item.content_item_id in valid_content_ids:
            _upsert_favorite_lww(
                db=db,
                user_id=current_user.id,
                content_item_id=fav_item.content_item_id,
                is_deleted=fav_item.is_deleted,
                incoming_updated_at=fav_item.updated_at,
            )

    for prog_item in payload.progress:
        if prog_item.content_item_id in valid_content_ids:
            _upsert_progress_lww(
                db=db,
                user_id=current_user.id,
                content_item_id=prog_item.content_item_id,
                last_result=prog_item.last_result,
                accessed_at=prog_item.accessed_at,
                incoming_updated_at=prog_item.updated_at,
            )

    db.commit()

    fav_stmt = select(Favorite).where(Favorite.user_id == current_user.id)
    prog_stmt = select(UserProgress).where(UserProgress.user_id == current_user.id)
    if payload.last_synced_at is not None:
        fav_stmt = fav_stmt.where(Favorite.updated_at > payload.last_synced_at)
        prog_stmt = prog_stmt.where(UserProgress.updated_at > payload.last_synced_at)

    favorites = db.scalars(fav_stmt.order_by(Favorite.updated_at.desc())).all()
    progress = db.scalars(prog_stmt.order_by(UserProgress.accessed_at.desc())).all()

    return SyncResponse(
        server_time=datetime.now(timezone.utc),
        favorites=[FavoriteOut.model_validate(f) for f in favorites],
        progress=[ProgressOut.model_validate(p) for p in progress],
    )
