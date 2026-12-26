import uuid
from datetime import datetime, timezone
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator


def ensure_utc(value: datetime) -> datetime:
    """Garante que o datetime esteja em UTC (converte ou anexa tzinfo=UTC)."""
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


class FavoriteUpsert(BaseModel):
    """Payload para marcar/desmarcar favorito com suporte a soft delete."""

    is_deleted: bool = False
    updated_at: datetime | None = None

    @field_validator("updated_at")
    @classmethod
    def _normalize_updated_at(cls, v: datetime | None) -> datetime | None:
        return ensure_utc(v) if v is not None else None


class FavoriteOut(BaseModel):
    """Schema de saída de favorito."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    content_item_id: uuid.UUID
    is_deleted: bool
    updated_at: datetime


class ProgressUpsert(BaseModel):
    """Payload para registrar acesso e último resultado em um item."""

    last_result: dict[str, Any] | None = None
    accessed_at: datetime | None = None
    updated_at: datetime | None = None

    @field_validator("accessed_at", "updated_at")
    @classmethod
    def _normalize_dates(cls, v: datetime | None) -> datetime | None:
        return ensure_utc(v) if v is not None else None


class ProgressOut(BaseModel):
    """Schema de saída de progresso/histórico do usuário."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    content_item_id: uuid.UUID
    last_result: dict[str, Any] | None
    accessed_at: datetime
    updated_at: datetime


class SyncFavoriteItem(BaseModel):
    """Item de favorito enviado pela fila offline."""

    content_item_id: uuid.UUID
    is_deleted: bool = False
    updated_at: datetime

    @field_validator("updated_at")
    @classmethod
    def _normalize_updated_at(cls, v: datetime) -> datetime:
        return ensure_utc(v)


class SyncProgressItem(BaseModel):
    """Item de progresso enviado pela fila offline."""

    content_item_id: uuid.UUID
    last_result: dict[str, Any] | None = None
    accessed_at: datetime
    updated_at: datetime

    @field_validator("accessed_at", "updated_at")
    @classmethod
    def _normalize_dates(cls, v: datetime) -> datetime:
        return ensure_utc(v)


class SyncRequest(BaseModel):
    """Lote de sincronização offline enviado pelo aplicativo."""

    favorites: list[SyncFavoriteItem] = Field(default_factory=list)
    progress: list[SyncProgressItem] = Field(default_factory=list)
    last_synced_at: datetime | None = None

    @field_validator("last_synced_at")
    @classmethod
    def _normalize_last_synced(cls, v: datetime | None) -> datetime | None:
        return ensure_utc(v) if v is not None else None


class SyncResponse(BaseModel):
    """Estado consolidado retornado pelo servidor após last-write-wins."""

    server_time: datetime
    favorites: list[FavoriteOut]
    progress: list[ProgressOut]
