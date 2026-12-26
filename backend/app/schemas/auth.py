import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models.user import ProfileType


class UserOut(BaseModel):
    """Representação pública do usuário (nunca expõe hashed_password)."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    email: EmailStr
    profile_type: ProfileType
    accepted_terms_at: datetime | None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class RegisterRequest(BaseModel):
    """Dados para cadastro de novo usuário por e-mail e senha."""

    name: str = Field(min_length=2, max_length=150)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)
    profile_type: ProfileType = ProfileType.ESTUDANTE
    accept_terms: bool = False


class LoginRequest(BaseModel):
    """Credenciais de login com e-mail e senha."""

    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class GoogleAuthRequest(BaseModel):
    """Payload de autenticação via Google OAuth (ID Token)."""

    id_token: str = Field(min_length=1)
    profile_type: ProfileType = ProfileType.ESTUDANTE
    accept_terms: bool = False


class RefreshTokenRequest(BaseModel):
    """Requisição para renovação do access token."""

    refresh_token: str = Field(min_length=1)


class ForgotPasswordRequest(BaseModel):
    """Requisição para iniciar fluxo de recuperação de senha."""

    email: EmailStr


class ResetPasswordRequest(BaseModel):
    """Requisição para redefinição de senha com token temporário."""

    token: str = Field(min_length=1)
    new_password: str = Field(min_length=6, max_length=128)


class TokenResponse(BaseModel):
    """Resposta padrão de autenticação com par de tokens JWT e usuário."""

    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: UserOut


class AccessTokenResponse(BaseModel):
    """Resposta de renovação de access token."""

    access_token: str
    token_type: str = "bearer"


class MessageResponse(BaseModel):
    """Resposta simples com mensagem informativa."""

    message: str
