"""API and SQL inventory tests for Pathroze Clothes."""

from pathlib import Path
import sys

from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

# Ensure workspace root is importable
ROOT_DIR = Path(__file__).resolve().parents[2]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend.database import Base, get_db
from backend.main import app
from backend.seed import seed_database


@pytest.fixture()
def client(tmp_path):
    db_file = tmp_path / "test_pathroze.db"
    test_engine = create_engine(
        f"sqlite:///{db_file.as_posix()}",
        connect_args={"check_same_thread": False},
        future=True,
    )

    @event.listens_for(test_engine, "connect")
    def _fk_pragma(dbapi_connection, _record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    TestingSessionLocal = sessionmaker(
        bind=test_engine, autoflush=False, autocommit=False, expire_on_commit=False
    )
    Base.metadata.create_all(bind=test_engine)
    with TestingSessionLocal() as db:
        seed_database(db)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def test_health_and_seeded_shirts(client: TestClient):
    health = client.get("/api/health")
    assert health.status_code == 200
    body = health.json()
    assert body["brand"] == "Pathroze Clothes"
    assert body["shirts_in_catalog"] == 5

    shirts = client.get("/api/shirts").json()
    assert len(shirts) == 5
    assert all(len(s["variants"]) == 6 for s in shirts)


def test_filter_and_shirt_detail(client: TestClient):
    linen = client.get("/api/shirts", params={"category": "Linen"}).json()
    assert len(linen) == 1
    assert linen[0]["slug"] == "kutch-breeze-camp-linen"

    detail = client.get("/api/shirts/surat-supima-ivory-poplin")
    assert detail.status_code == 200
    assert detail.json()["fabric"] == "100% Supima Cotton Poplin"


def test_order_decrements_sql_stock_and_prevents_oversell(client: TestClient):
    before = client.get("/api/shirts/surat-supima-ivory-poplin").json()
    m_before = next(v for v in before["variants"] if v["size"] == "M")["stock_qty"]

    order_resp = client.post(
        "/api/orders",
        json={
            "customer_name": "Aarav Sharma",
            "customer_email": "aarav@example.in",
            "shipping_address": "12 Indiranagar 100 Feet Road",
            "city": "Bengaluru",
            "postal_code": "560001",
            "country": "India",
            "items": [{"shirt_id": before["id"], "size": "M", "quantity": 2}],
        },
    )
    assert order_resp.status_code == 201
    order = order_resp.json()
    assert order["order_number"].startswith("PTR-")
    assert order["subtotal_cents"] == before["price_cents"] * 2
    assert order["shipping_cents"] == 0  # Over ₹4,000 threshold

    after = client.get("/api/shirts/surat-supima-ivory-poplin").json()
    m_after = next(v for v in after["variants"] if v["size"] == "M")["stock_qty"]
    assert m_after == m_before - 2

    # Order lookup works
    lookup = client.get(f"/api/orders/{order['order_number']}")
    assert lookup.status_code == 200
    assert lookup.json()["customer_email"] == "aarav@example.in"

    # Oversell returns 409 Conflict
    oversell = client.post(
        "/api/orders",
        json={
            "customer_name": "Aarav Sharma",
            "customer_email": "aarav@example.in",
            "shipping_address": "12 Indiranagar 100 Feet Road",
            "city": "Bengaluru",
            "postal_code": "560001",
            "country": "India",
            "items": [{"shirt_id": before["id"], "size": "M", "quantity": 20}],
        },
    )
    assert oversell.status_code == 409


def test_newsletter_subscription(client: TestClient):
    res1 = client.post("/api/newsletter", json={"email": "studio@pathroze.com"})
    assert res1.status_code == 201
    res2 = client.post("/api/newsletter", json={"email": "studio@pathroze.com"})
    assert res2.status_code == 201
    assert "already" in res2.json()["message"].lower()
