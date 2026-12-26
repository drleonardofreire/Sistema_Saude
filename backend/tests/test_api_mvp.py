from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.compiler import compiles
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.seed_content import seed_content
from app.db.session import Base, get_db
from app.main import app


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
        seed_content(db)

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)


def test_health_check(client: TestClient):
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"


def test_content_versions_and_mvp_items_contract(client: TestClient):
    versions_res = client.get("/api/v1/content/versions")
    assert versions_res.status_code == 200
    versions = {v["module_type"]: v["version"] for v in versions_res.json()}
    assert versions.get("calculator", 0) >= 1
    assert versions.get("scale", 0) >= 1

    items_res = client.get("/api/v1/content/items?is_mvp=true")
    assert items_res.status_code == 200
    items = items_res.json()
    assert len(items) == 6

    expected_slugs = {
        "gasometria-arterial",
        "peso-predito-vt",
        "indice-tobin",
        "escala-glasgow",
        "escala-mrc",
        "escala-borg-modificada",
    }
    assert {item["slug"] for item in items} == expected_slugs

    for item in items:
        assert isinstance(item["payload"], dict) and len(item["payload"]) > 0
        assert isinstance(item["clinical_reference"], str)
        assert len(item["clinical_reference"].strip()) > 0


def test_auth_lgpd_and_sync_last_write_wins(client: TestClient):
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

    me = client.get("/api/v1/users/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["email"] == "leonardo@teste.com"

    items_res = client.get("/api/v1/content/items?is_mvp=true")
    assert items_res.status_code == 200
    item_id = items_res.json()[0]["id"]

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

    # Timestamp mais antigo tentando deletar NÃO deve sobrescrever o mais recente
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

    # Exclusão definitiva LGPD
    del_res = client.delete("/api/v1/users/me", headers=headers)
    assert del_res.status_code == 200

    me_after = client.get("/api/v1/users/me", headers=headers)
    assert me_after.status_code == 401
