import uuid
from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.compiler import compiles
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.session import Base, get_db
from app.main import app
from app.models.content import ContentItem, ContentType


@compiles(JSONB, "sqlite")
def _compile_jsonb_sqlite(_type, _compiler, **_kw) -> str:
    return "JSON"


@pytest.fixture()
def client():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(
        autocommit=False,
        autoflush=False,
        bind=engine,
    )
    Base.metadata.create_all(bind=engine)

    def override_get_db():
        db: Session = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    with TestingSessionLocal() as db:
        db.add(
            ContentItem(
                id=uuid.uuid4(),
                slug="indice-tobin",
                type=ContentType.CALCULATOR.value,
                category="Índices Preditivos",
                title="Índice de Tobin (IRRS)",
                subtitle="FR / Vt",
                payload={"kind": "calculator"},
                clinical_reference="Yang & Tobin, NEJM 1991",
                version=1,
                is_mvp=True,
                is_active=True,
            )
        )
        db.commit()

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)


def test_health_check(client: TestClient):
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"


def test_auth_lgpd_and_sync_last_write_wins(client: TestClient):
    # 1. Registro
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "name": "Leonardo Fisio",
            "email": "leonardo@teste.com",
            "password": "senha-segura-123",
            "profile_type": "fisioterapeuta",
            "accept_terms": True,
        },
    )
    assert reg.status_code == 201
    tokens = reg.json()
    assert "access_token" in tokens
    assert "hashed_password" not in tokens["user"]

    headers = {"Authorization": f"Bearer {tokens['access_token']}"}

    # 2. /users/me
    me = client.get("/api/v1/users/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["email"] == "leonardo@teste.com"

    # 3. Buscar item de conteúdo
    items_res = client.get("/api/v1/content/items?is_mvp=true")
    assert items_res.status_code == 200
    item_id = items_res.json()[0]["id"]

    # 4. Sync LWW: timestamp mais recente vence; mais antigo não sobrescreve
    t_new = datetime.now(timezone.utc)
    t_old = t_new - timedelta(minutes=10)

    sync1 = client.post(
        "/api/v1/sync",
        headers=headers,
        json={
            "favorites": [
                {
                    "content_item_id": item_id,
                    "is_deleted": False,
                    "updated_at": t_new.isoformat(),
                }
            ],
            "progress": [],
        },
    )
    assert sync1.status_code == 200
    assert sync1.json()["favorites"][0]["is_deleted"] is False

    # Tentativa com timestamp antigo tentando deletar NÃO deve sobrescrever
    sync2 = client.post(
        "/api/v1/sync",
        headers=headers,
        json={
            "favorites": [
                {
                    "content_item_id": item_id,
                    "is_deleted": True,
                    "updated_at": t_old.isoformat(),
                }
            ],
            "progress": [],
        },
    )
    assert sync2.status_code == 200
    assert sync2.json()["favorites"][0]["is_deleted"] is False

    # 5. Exclusão definitiva LGPD
    del_res = client.delete("/api/v1/users/me", headers=headers)
    assert del_res.status_code == 200

    me_after = client.get("/api/v1/users/me", headers=headers)
    assert me_after.status_code == 401
