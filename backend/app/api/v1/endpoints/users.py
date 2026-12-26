from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.auth import MessageResponse, UserOut

router = APIRouter()


@router.get(
    "/me",
    response_model=UserOut,
    summary="Dados do usuário autenticado",
)
def read_current_user(
    current_user: User = Depends(get_current_user),
) -> UserOut:
    """Retorna os dados públicos do usuário logado."""
    return UserOut.model_validate(current_user)


@router.put(
    "/me/accept-terms",
    response_model=UserOut,
    summary="Registrar aceite do Termo Clínico",
)
def accept_clinical_terms(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserOut:
    """Registra a data/hora em UTC do aceite do Termo Clínico pelo usuário."""
    now = datetime.now(timezone.utc)
    current_user.accepted_terms_at = now
    current_user.updated_at = now
    db.commit()
    db.refresh(current_user)
    return UserOut.model_validate(current_user)


@router.delete(
    "/me",
    response_model=MessageResponse,
    summary="Excluir conta definitivamente (LGPD)",
)
def delete_current_user(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    """Exclui definitivamente o usuário e todos os seus dados associados (LGPD)."""
    db.delete(current_user)
    db.commit()
    return MessageResponse(
        message="Conta e dados associados excluídos definitivamente."
    )
