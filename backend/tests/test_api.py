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


def test_seller_admin_requires_auth_and_allows_crud(client: TestClient):
    # Guests cannot access Seller Studio endpoints
    unauth_overview = client.get("/api/admin/overview")
    assert unauth_overview.status_code == 401
    unauth_create = client.post("/api/admin/shirts", json={})
    assert unauth_create.status_code == 401

    # Wrong password fails
    bad_login = client.post(
        "/api/seller/login",
        json={"seller_id": "pathroze-seller", "password": "wrong-password"},
    )
    assert bad_login.status_code == 401

    # Valid seller login returns bearer token
    login = client.post(
        "/api/seller/login",
        json={"seller_id": "pathroze-seller", "password": "Pathroze@2026"},
    )
    assert login.status_code == 200
    token = login.json()["token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Upload a mock PNG shirt image
    upload = client.post(
        "/api/admin/upload-image",
        headers=headers,
        files={"file": ("lucknow-shirt.png", b"\x89PNG\r\n\x1a\nfakeimagedata", "image/png")},
    )
    assert upload.status_code == 201
    image_url = upload.json()["image_url"]
    assert image_url.startswith("/api/uploads/shirts/")

    # Create a new shirt via seller admin
    created = client.post(
        "/api/admin/shirts",
        headers=headers,
        json={
            "name": "No. 06 Lucknow Chikankari Poplin",
            "subtitle": "Hand-embroidered cotton festive shirt",
            "description": "Soft breathable cotton shirt featuring tonal Lucknowi embroidery.",
            "price_rupees": 4199,
            "fabric": "100% Pure Cotton",
            "fit": "Relaxed",
            "collar_style": "Mandarin Collar",
            "color_name": "Chalk White",
            "color_hex": "#F7F4ED",
            "category": "Festive",
            "image_url": image_url,
            "is_featured": True,
            "badge": "New Arrival",
            "stock": {"XS": 4, "S": 8, "M": 10, "L": 10, "XL": 6, "XXL": 2},
        },
    )
    assert created.status_code == 201
    shirt = created.json()
    assert shirt["price_cents"] == 419900
    assert shirt["slug"] == "no-06-lucknow-chikankari-poplin"
    assert len(shirt["variants"]) == 6

    # Update price and stock
    updated = client.put(
        f"/api/admin/shirts/{shirt['id']}",
        headers=headers,
        json={
            "name": "No. 06 Lucknow Chikankari Poplin",
            "subtitle": "Hand-embroidered cotton festive shirt",
            "description": "Soft breathable cotton shirt featuring tonal Lucknowi embroidery.",
            "price_rupees": 3999,
            "fabric": "100% Pure Cotton",
            "fit": "Relaxed",
            "collar_style": "Mandarin Collar",
            "color_name": "Chalk White",
            "color_hex": "#F7F4ED",
            "category": "Festive",
            "image_url": image_url,
            "is_featured": True,
            "badge": "Bestseller",
            "stock": {"XS": 4, "S": 8, "M": 15, "L": 10, "XL": 6, "XXL": 2},
        },
    )
    assert updated.status_code == 200
    assert updated.json()["price_cents"] == 399900
    m_stock = next(v for v in updated.json()["variants"] if v["size"] == "M")["stock_qty"]
    assert m_stock == 15

    # Overview stats reflect the new shirt
    overview = client.get("/api/admin/overview", headers=headers)
    assert overview.status_code == 200
    assert overview.json()["total_shirts"] == 6

    # Delete the newly added shirt (no orders yet)
    deleted = client.delete(f"/api/admin/shirts/{shirt['id']}", headers=headers)
    assert deleted.status_code == 200
    assert deleted.json()["deleted"] is True

    # Logout invalidates token
    logout = client.post("/api/seller/logout", headers=headers)
    assert logout.status_code == 200
    assert client.get("/api/admin/overview", headers=headers).status_code == 401


def test_unified_login_separates_customer_and_seller_by_unique_id(client: TestClient):
    # Customer cannot register using the reserved Seller ID
    reserved = client.post(
        "/api/auth/register",
        json={
            "customer_id": "pathroze-seller",
            "full_name": "Fake Seller",
            "email": "fake@example.in",
            "password": "Password123",
        },
    )
    assert reserved.status_code == 409

    # Customer registers their own unique ID
    reg = client.post(
        "/api/auth/register",
        json={
            "customer_id": "aarav_01",
            "full_name": "Aarav Sharma",
            "email": "aarav.sharma@example.in",
            "password": "Password123",
        },
    )
    assert reg.status_code == 201
    cust_data = reg.json()
    assert cust_data["role"] == "customer"
    assert cust_data["account_id"] == "aarav_01"

    # Customer logs in via unified /api/auth/login -> role is customer and blocked from /api/admin/*
    cust_login = client.post(
        "/api/auth/login",
        json={"identifier": "aarav_01", "password": "Password123"},
    )
    assert cust_login.status_code == 200
    assert cust_login.json()["role"] == "customer"
    cust_headers = {"Authorization": f"Bearer {cust_login.json()['token']}"}
    assert client.get("/api/admin/overview", headers=cust_headers).status_code == 401
    assert client.get("/api/customer/orders", headers=cust_headers).status_code == 200

    # Seller logs in via the exact same /api/auth/login using unique seller ID -> role is seller
    seller_login = client.post(
        "/api/auth/login",
        json={"identifier": "pathroze-seller", "password": "Pathroze@2026"},
    )
    assert seller_login.status_code == 200
    assert seller_login.json()["role"] == "seller"
    assert seller_login.json()["account_id"] == "pathroze-seller"
    seller_headers = {"Authorization": f"Bearer {seller_login.json()['token']}"}
    assert client.get("/api/admin/overview", headers=seller_headers).status_code == 200
