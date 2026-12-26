import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict

from app.models.content import ContentType


class ContentItemOut(BaseModel):
    """Schema de saída para itens clínicos (calculadoras, escalas, POPs, exames)."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    slug: str
    type: ContentType
    category: str
    title: str
    subtitle: str | None
    payload: dict[str, Any]
    clinical_reference: str | None
    version: int
    is_mvp: bool
    is_active: bool
    updated_at: datetime


class ContentVersionOut(BaseModel):
    """Schema de saída para controle de versão por módulo."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    module_type: str
    version: int
    updated_at: datetime
