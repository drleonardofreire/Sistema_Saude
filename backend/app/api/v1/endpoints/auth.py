import logging
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import (
    create_access_token,
    create_password_reset_token,
    create_refresh_token,
    decode_token,
    hash_password,
    verify_password,
)
from app.db.session import get_db
from app.models.user import User
from app.schemas.auth import (
    AccessTokenResponse,
    ForgotPasswordRequest,
    GoogleAuthRequest,
    LoginRequest,
    MessageResponse,
    RefreshTokenRequest,
    RegisterRequest,
    ResetPasswordRequest,
    TokenResponse,
    UserOut,
)

logger = logging.getLogger(__name__)

router = APIRouter()


def _build_token_response(user: User) -> TokenResponse:
    return TokenResponse(
        access_token=create_access_token(user.id),
        refresh_token=create_refresh_token(user.id),
        user=UserOut.model_validate(user),
    )


@router.post(
    "/register",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cadastro de usuário com e-mail e senha",
)
def register(
    payload: RegisterRequest,
    db: Session = Depends(get_db),
) -> TokenResponse:
    """Cria uma nova conta com e-mail/senha e retorna os tokens JWT."""
    normalized_email = payload.email.lower().strip()
    existing = db.scalar(select(User).where(User.email == normalized_email))
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Já existe uma conta cadastrada com este e-mail.",
        )

    now = datetime.now(timezone.utc)
    user = User(
        name=payload.name.strip(),
        email=normalized_email,
        hashed_password=hash_password(payload.password),
        profile_type=payload.profile_type.value,
        accepted_terms_at=now if payload.accept_terms else None,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return _build_token_response(user)


@router.post(
    "/login",
    response_model=TokenResponse,
    summary="Login com e-mail e senha",
)
def login(
    payload: LoginRequest,
    db: Session = Depends(get_db),
) -> TokenResponse:
    """Valida credenciais de e-mail/senha e retorna access e refresh tokens."""
    normalized_email = payload.email.lower().strip()
    user = db.scalar(select(User).where(User.email == normalized_email))

    if (
        user is None
        or not user.hashed_password
        or not verify_password(payload.password, user.hashed_password)
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="E-mail ou senha inválidos.",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Conta desativada.",
        )

    return _build_token_response(user)


@router.post(
    "/google",
    response_model=TokenResponse,
    summary="Login social com Google OAuth",
)
def google_login(
    payload: GoogleAuthRequest,
    db: Session = Depends(get_db),
) -> TokenResponse:
    """Valida o id_token do Google, cria ou vincula o usuário e retorna tokens JWT."""
    if not settings.GOOGLE_CLIENT_ID:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="GOOGLE_CLIENT_ID não configurado no servidor.",
        )

    try:
        id_info = google_id_token.verify_oauth2_token(
            payload.id_token,
            google_requests.Request(),
            settings.GOOGLE_CLIENT_ID,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token do Google inválido ou expirado.",
        ) from exc

    google_sub = id_info.get("sub")
    email = id_info.get("email")
    if not google_sub or not email or not id_info.get("email_verified", False):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Conta Google sem e-mail verificado.",
        )

    normalized_email = str(email).lower().strip()
    user = db.scalar(select(User).where(User.google_id == google_sub))
    if user is None:
        user = db.scalar(select(User).where(User.email == normalized_email))

    now = datetime.now(timezone.utc)
    if user is None:
        display_name = str(id_info.get("name") or normalized_email.split("@")[0])
        user = User(
            name=display_name[:150],
            email=normalized_email,
            hashed_password=None,
            google_id=google_sub,
            profile_type=payload.profile_type.value,
            accepted_terms_at=now if payload.accept_terms else None,
            is_active=True,
        )
        db.add(user)
    else:
        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Conta desativada.",
            )
        if user.google_id is None:
            user.google_id = google_sub
        if payload.accept_terms and user.accepted_terms_at is None:
            user.accepted_terms_at = now

    db.commit()
    db.refresh(user)
    return _build_token_response(user)


@router.post(
    "/refresh",
    response_model=AccessTokenResponse,
    summary="Renovar access token via refresh token",
)
def refresh_access_token(
    payload: RefreshTokenRequest,
    db: Session = Depends(get_db),
) -> AccessTokenResponse:
    """Valida um refresh token e emite um novo access token."""
    decoded = decode_token(payload.refresh_token, expected_type="refresh")
    try:
        user_id = uuid.UUID(str(decoded["sub"]))
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token inválido.",
        ) from exc

    user = db.get(User, user_id)
    if user is None or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Usuário não encontrado ou inativo.",
        )

    return AccessTokenResponse(access_token=create_access_token(user.id))


@router.post(
    "/forgot-password",
    response_model=MessageResponse,
    summary="Solicitar redefinição de senha",
)
def forgot_password(
    payload: ForgotPasswordRequest,
    db: Session = Depends(get_db),
) -> MessageResponse:
    """Gera token temporário de redefinição (em desenvolvimento, registra no console)."""
    normalized_email = payload.email.lower().strip()
    user = db.scalar(select(User).where(User.email == normalized_email))

    if user is not None and user.is_active:
        reset_token = create_password_reset_token(user.id)
        if settings.ENVIRONMENT == "development":
            logger.warning(
                "[DEV] Token de redefinição de senha para %s: %s",
                normalized_email,
                reset_token,
            )

    return MessageResponse(
        message="Se o e-mail estiver cadastrado, enviaremos as instruções de redefinição."
    )


@router.post(
    "/reset-password",
    response_model=MessageResponse,
    summary="Redefinir senha com token temporário",
)
def reset_password(
    payload: ResetPasswordRequest,
    db: Session = Depends(get_db),
) -> MessageResponse:
    """Valida o token temporário e atualiza a senha do usuário."""
    decoded = decode_token(payload.token, expected_type="password_reset")
    try:
        user_id = uuid.UUID(str(decoded["sub"]))
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token de redefinição inválido.",
        ) from exc

    user = db.get(User, user_id)
    if user is None or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Usuário não encontrado ou inativo.",
        )

    user.hashed_password = hash_password(payload.new_password)
    user.updated_at = datetime.now(timezone.utc)
    db.commit()

    return MessageResponse(message="Senha redefinida com sucesso.")
