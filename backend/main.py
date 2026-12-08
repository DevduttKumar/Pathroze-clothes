"""FastAPI application for Pathroze Clothes — exclusive shirt-only storefront & seller admin API."""

from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
import re
import secrets
from typing import List, Optional

from fastapi import Depends, FastAPI, File, Header, HTTPException, Query, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from .database import Base, SessionLocal, engine, get_db
from .models import (
    Customer,
    CustomerSession,
    NewsletterSubscriber,
    Order,
    OrderItem,
    Seller,
    SellerSession,
    Shirt,
    ShirtVariant,
)
from .schemas import (
    AdminOrderStatusUpdate,
    AdminOverviewOut,
    AdminShirtUpsert,
    AuthAccountOut,
    AuthSessionOut,
    CatalogFiltersOut,
    CustomerRegisterIn,
    NewsletterCreate,
    NewsletterOut,
    OrderCreate,
    OrderOut,
    SellerLoginIn,
    SellerMeOut,
    SellerPasswordChangeIn,
    SellerSessionOut,
    ShirtOut,
    UnifiedLoginIn,
    VALID_SIZES,
)
from .security import hash_password, hash_token, verify_password
from .seed import seed_database

FREE_SHIPPING_THRESHOLD_CENTS = 400000  # ₹4,000.00 (in paise)
STANDARD_SHIPPING_CENTS = 19900         # ₹199.00 (in paise)

BASE_DIR = Path(__file__).resolve().parent
UPLOADS_ROOT = BASE_DIR / "uploads"
SHIRT_UPLOADS_DIR = UPLOADS_ROOT / "shirts"
SHIRT_UPLOADS_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
MAX_IMAGE_BYTES = 8 * 1024 * 1024  # 8 MB


def _slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return slug or f"shirt-{secrets.token_hex(3)}"


def _unique_slug(db: Session, base_name: str, ignore_shirt_id: Optional[int] = None) -> str:
    candidate = _slugify(base_name)
    counter = 2
    while True:
        stmt = select(Shirt.id).where(Shirt.slug == candidate)
        if ignore_shirt_id is not None:
            stmt = stmt.where(Shirt.id != ignore_shirt_id)
        if db.scalar(stmt) is None:
            return candidate
        candidate = f"{_slugify(base_name)}-{counter}"
        counter += 1


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Ensure SQL tables exist and seed initial Pathroze shirts on startup."""
    SHIRT_UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_database(db)
    yield


app = FastAPI(
    title="Pathroze Clothes API",
    description="Backend API and SQL inventory engine for Pathroze Clothes — engineered exclusively for shirts.",
    version="1.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/api/uploads", StaticFiles(directory=str(UPLOADS_ROOT)), name="uploads")


@app.get("/api/health")
def health_check(db: Session = Depends(get_db)):
    """Verify SQL database connection and report live catalog/order counts."""
    shirt_count = db.scalar(select(func.count(Shirt.id))) or 0
    order_count = db.scalar(select(func.count(Order.id))) or 0
    return {
        "status": "ok",
        "brand": "Pathroze Clothes",
        "category_focus": "Shirts Only",
        "shirts_in_catalog": shirt_count,
        "orders_recorded": order_count,
    }


@app.get("/api/filters", response_model=CatalogFiltersOut)
def get_catalog_filters(db: Session = Depends(get_db)):
    """Return distinct shirt categories, fits, fabrics, and supported sizes from SQL."""
    categories = list(db.scalars(select(Shirt.category).distinct().order_by(Shirt.category)))
    fits = list(db.scalars(select(Shirt.fit).distinct().order_by(Shirt.fit)))
    fabrics = list(db.scalars(select(Shirt.fabric).distinct().order_by(Shirt.fabric)))
    return CatalogFiltersOut(
        categories=categories,
        fits=fits,
        fabrics=fabrics,
        sizes=list(VALID_SIZES),
    )


@app.get("/api/shirts", response_model=List[ShirtOut])
def list_shirts(
    category: Optional[str] = Query(default=None),
    fit: Optional[str] = Query(default=None),
    fabric: Optional[str] = Query(default=None),
    size: Optional[str] = Query(default=None),
    featured: Optional[bool] = Query(default=None),
    search: Optional[str] = Query(default=None),
    sort: str = Query(default="featured", pattern="^(featured|price_asc|price_desc|newest)$"),
    db: Session = Depends(get_db),
):
    """Query the SQL shirt catalog with optional filtering and sorting."""
    stmt = select(Shirt).options(selectinload(Shirt.variants))

    if category and category.lower() != "all":
        stmt = stmt.where(func.lower(Shirt.category) == category.strip().lower())
    if fit and fit.lower() != "all":
        stmt = stmt.where(func.lower(Shirt.fit) == fit.strip().lower())
    if fabric and fabric.lower() != "all":
        stmt = stmt.where(func.lower(Shirt.fabric) == fabric.strip().lower())
    if featured is not None:
        stmt = stmt.where(Shirt.is_featured == featured)
    if search and search.strip():
        pattern = f"%{search.strip().lower()}%"
        stmt = stmt.where(
            func.lower(Shirt.name).like(pattern)
            | func.lower(Shirt.subtitle).like(pattern)
            | func.lower(Shirt.fabric).like(pattern)
            | func.lower(Shirt.color_name).like(pattern)
            | func.lower(Shirt.category).like(pattern)
        )
    if size and size.upper() in VALID_SIZES:
        stmt = stmt.where(
            Shirt.variants.any(
                (ShirtVariant.size == size.upper()) & (ShirtVariant.stock_qty > 0)
            )
        )

    if sort == "price_asc":
        stmt = stmt.order_by(Shirt.price_cents.asc(), Shirt.id.asc())
    elif sort == "price_desc":
        stmt = stmt.order_by(Shirt.price_cents.desc(), Shirt.id.asc())
    elif sort == "newest":
        stmt = stmt.order_by(Shirt.id.desc())
    else:
        stmt = stmt.order_by(Shirt.is_featured.desc(), Shirt.id.asc())

    return list(db.scalars(stmt).all())


@app.get("/api/shirts/{slug}", response_model=ShirtOut)
def get_shirt(slug: str, db: Session = Depends(get_db)):
    """Retrieve a single shirt and all per-size SQL inventory rows by slug."""
    stmt = select(Shirt).options(selectinload(Shirt.variants)).where(Shirt.slug == slug)
    shirt = db.scalar(stmt)
    if shirt is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Shirt not found.")
    return shirt


@app.post("/api/orders", response_model=OrderOut, status_code=status.HTTP_201_CREATED)
def create_order(payload: OrderCreate, db: Session = Depends(get_db)):
    """Place a shirt order and atomically decrement per-size SQL inventory."""
    merged_quantities: dict[tuple[int, str], int] = {}
    for item in payload.items:
        key = (item.shirt_id, item.size)
        merged_quantities[key] = merged_quantities.get(key, 0) + item.quantity

    subtotal_cents = 0
    order_items: list[OrderItem] = []

    for (shirt_id, size), qty in merged_quantities.items():
        shirt = db.scalar(select(Shirt).where(Shirt.id == shirt_id))
        if shirt is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Shirt id {shirt_id} was not found.",
            )

        variant = db.scalar(
            select(ShirtVariant).where(
                ShirtVariant.shirt_id == shirt_id,
                ShirtVariant.size == size,
            )
        )
        if variant is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Size {size} is unavailable for {shirt.name}.",
            )
        if variant.stock_qty < qty:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=(
                    f"Insufficient stock for {shirt.name} ({size}): "
                    f"requested {qty}, only {variant.stock_qty} remaining."
                ),
            )

        variant.stock_qty -= qty
        subtotal_cents += shirt.price_cents * qty
        order_items.append(
            OrderItem(
                shirt_id=shirt.id,
                variant_id=variant.id,
                shirt_name=shirt.name,
                size=size,
                unit_price_cents=shirt.price_cents,
                quantity=qty,
            )
        )

    shipping_cents = 0 if subtotal_cents >= FREE_SHIPPING_THRESHOLD_CENTS else STANDARD_SHIPPING_CENTS
    total_cents = subtotal_cents + shipping_cents
    order_number = f"PTR-{secrets.token_hex(3).upper()}"

    order = Order(
        order_number=order_number,
        customer_name=payload.customer_name,
        customer_email=payload.customer_email,
        shipping_address=payload.shipping_address,
        city=payload.city,
        postal_code=payload.postal_code,
        country=payload.country,
        subtotal_cents=subtotal_cents,
        shipping_cents=shipping_cents,
        total_cents=total_cents,
        status="confirmed",
        items=order_items,
    )
    db.add(order)
    db.commit()

    created_order = db.scalar(
        select(Order).options(selectinload(Order.items)).where(Order.id == order.id)
    )
    return created_order


@app.get("/api/orders/{order_number}", response_model=OrderOut)
def get_order(order_number: str, db: Session = Depends(get_db)):
    """Look up a placed order and its shirt line items by order number."""
    cleaned = order_number.strip().upper()
    stmt = select(Order).options(selectinload(Order.items)).where(Order.order_number == cleaned)
    order = db.scalar(stmt)
    if order is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")
    return order


@app.post("/api/newsletter", response_model=NewsletterOut, status_code=status.HTTP_201_CREATED)
def subscribe_newsletter(payload: NewsletterCreate, db: Session = Depends(get_db)):
    """Save an email address to the Pathroze Clothes SQL newsletter table."""
    existing = db.scalar(
        select(NewsletterSubscriber).where(NewsletterSubscriber.email == payload.email)
    )
    if existing is not None:
        return NewsletterOut(
            email=existing.email,
            message="You are already on the Pathroze private release list.",
        )

    subscriber = NewsletterSubscriber(email=payload.email)
    db.add(subscriber)
    db.commit()
    return NewsletterOut(
        email=subscriber.email,
        message="Welcome to the Pathroze atelier list. You will hear first when new shirt runs drop.",
    )


# ---------------------------------------------------------------------------
# Seller Authentication & Protected Admin Endpoints
# ---------------------------------------------------------------------------

SESSION_TTL_DAYS = 7


def _extract_bearer_token(authorization: Optional[str]) -> Optional[str]:
    if not authorization:
        return None
    parts = authorization.split(" ", 1)
    if len(parts) != 2 or parts[0].lower() != "bearer":
        return None
    return parts[1].strip() or None


def _is_expired(expires_at: datetime) -> bool:
    aware = expires_at if expires_at.tzinfo is not None else expires_at.replace(tzinfo=timezone.utc)
    return aware <= datetime.now(timezone.utc)


def require_seller(
    authorization: Optional[str] = Header(default=None),
    db: Session = Depends(get_db),
) -> Seller:
    """Validate Bearer session token and return the authenticated Seller."""
    raw_token = _extract_bearer_token(authorization)
    if not raw_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Seller sign-in required.",
        )

    session_row = db.scalar(
        select(SellerSession)
        .options(selectinload(SellerSession.seller))
        .where(SellerSession.token_hash == hash_token(raw_token))
    )
    if session_row is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired seller session.",
        )

    if _is_expired(session_row.expires_at):
        db.delete(session_row)
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Seller session expired. Please sign in again.",
        )

    return session_row.seller


def require_customer(
    authorization: Optional[str] = Header(default=None),
    db: Session = Depends(get_db),
) -> Customer:
    """Validate Bearer session token and return the authenticated Customer."""
    raw_token = _extract_bearer_token(authorization)
    if not raw_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Customer sign-in required.",
        )

    session_row = db.scalar(
        select(CustomerSession)
        .options(selectinload(CustomerSession.customer))
        .where(CustomerSession.token_hash == hash_token(raw_token))
    )
    if session_row is None or _is_expired(session_row.expires_at):
        if session_row is not None:
            db.delete(session_row)
            db.commit()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired customer session.",
        )

    return session_row.customer


@app.post("/api/auth/register", response_model=AuthSessionOut, status_code=status.HTTP_201_CREATED)
def register_customer(payload: CustomerRegisterIn, db: Session = Depends(get_db)):
    """Register a new customer account, guaranteeing ID does not collide with seller ID."""
    seller_collision = db.scalar(
        select(Seller.id).where(
            (Seller.seller_id == payload.customer_id) | (Seller.seller_id == payload.email)
        )
    )
    if seller_collision is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This ID is reserved and cannot be used for a customer account.",
        )

    existing_customer = db.scalar(
        select(Customer.id).where(
            (Customer.customer_id == payload.customer_id) | (Customer.email == payload.email)
        )
    )
    if existing_customer is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this Customer ID or email already exists.",
        )

    customer = Customer(
        customer_id=payload.customer_id,
        full_name=payload.full_name,
        email=payload.email,
        password_hash=hash_password(payload.password),
    )
    db.add(customer)
    db.flush()

    raw_token = secrets.token_urlsafe(32)
    db.add(
        CustomerSession(
            customer_pk=customer.id,
            token_hash=hash_token(raw_token),
            expires_at=datetime.now(timezone.utc) + timedelta(days=SESSION_TTL_DAYS),
        )
    )
    db.commit()

    return AuthSessionOut(
        token=raw_token,
        role="customer",
        account_id=customer.customer_id,
        display_name=customer.full_name,
        email=customer.email,
    )


@app.post("/api/auth/login", response_model=AuthSessionOut)
def unified_login(payload: UnifiedLoginIn, db: Session = Depends(get_db)):
    """Authenticate either seller or customer on one login endpoint; role is determined by unique ID."""
    # Check unique seller ID first
    seller = db.scalar(select(Seller).where(Seller.seller_id == payload.identifier))
    if seller is not None:
        if not verify_password(payload.password, seller.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect ID or password.",
            )
        raw_token = secrets.token_urlsafe(32)
        db.add(
            SellerSession(
                seller_pk=seller.id,
                token_hash=hash_token(raw_token),
                expires_at=datetime.now(timezone.utc) + timedelta(days=SESSION_TTL_DAYS),
            )
        )
        db.commit()
        return AuthSessionOut(
            token=raw_token,
            role="seller",
            account_id=seller.seller_id,
            display_name=seller.display_name,
            email=None,
        )

    # Otherwise check customer by unique customer_id or email
    customer = db.scalar(
        select(Customer).where(
            (Customer.customer_id == payload.identifier) | (Customer.email == payload.identifier)
        )
    )
    if customer is None or not verify_password(payload.password, customer.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect ID or password.",
        )

    raw_token = secrets.token_urlsafe(32)
    db.add(
        CustomerSession(
            customer_pk=customer.id,
            token_hash=hash_token(raw_token),
            expires_at=datetime.now(timezone.utc) + timedelta(days=SESSION_TTL_DAYS),
        )
    )
    db.commit()
    return AuthSessionOut(
        token=raw_token,
        role="customer",
        account_id=customer.customer_id,
        display_name=customer.full_name,
        email=customer.email,
    )


@app.get("/api/auth/me", response_model=AuthAccountOut)
def unified_me(
    authorization: Optional[str] = Header(default=None),
    db: Session = Depends(get_db),
):
    """Return the signed-in seller or customer profile from Bearer token."""
    raw_token = _extract_bearer_token(authorization)
    if not raw_token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Sign-in required.")
    token_hash = hash_token(raw_token)

    seller_session = db.scalar(
        select(SellerSession)
        .options(selectinload(SellerSession.seller))
        .where(SellerSession.token_hash == token_hash)
    )
    if seller_session is not None:
        if _is_expired(seller_session.expires_at):
            db.delete(seller_session)
            db.commit()
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session expired.")
        return AuthAccountOut(
            role="seller",
            account_id=seller_session.seller.seller_id,
            display_name=seller_session.seller.display_name,
            email=None,
        )

    cust_session = db.scalar(
        select(CustomerSession)
        .options(selectinload(CustomerSession.customer))
        .where(CustomerSession.token_hash == token_hash)
    )
    if cust_session is not None:
        if _is_expired(cust_session.expires_at):
            db.delete(cust_session)
            db.commit()
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session expired.")
        return AuthAccountOut(
            role="customer",
            account_id=cust_session.customer.customer_id,
            display_name=cust_session.customer.full_name,
            email=cust_session.customer.email,
        )

    raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid session.")


@app.post("/api/auth/logout")
def unified_logout(
    authorization: Optional[str] = Header(default=None),
    db: Session = Depends(get_db),
):
    """Revoke either a seller or customer session token."""
    raw_token = _extract_bearer_token(authorization)
    if raw_token:
        token_hash = hash_token(raw_token)
        s_row = db.scalar(select(SellerSession).where(SellerSession.token_hash == token_hash))
        if s_row is not None:
            db.delete(s_row)
        c_row = db.scalar(select(CustomerSession).where(CustomerSession.token_hash == token_hash))
        if c_row is not None:
            db.delete(c_row)
        db.commit()
    return {"logged_out": True}


@app.get("/api/customer/orders", response_model=List[OrderOut])
def get_customer_orders(
    customer: Customer = Depends(require_customer),
    db: Session = Depends(get_db),
):
    """Return all placed orders associated with the signed-in customer's email."""
    stmt = (
        select(Order)
        .options(selectinload(Order.items))
        .where(func.lower(Order.customer_email) == customer.email.lower())
        .order_by(Order.id.desc())
    )
    return list(db.scalars(stmt).all())


@app.post("/api/seller/login", response_model=SellerSessionOut)
def seller_login(payload: SellerLoginIn, db: Session = Depends(get_db)):
    """Authenticate a seller using Seller ID and password."""
    seller = db.scalar(select(Seller).where(Seller.seller_id == payload.seller_id))
    if seller is None or not verify_password(payload.password, seller.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect Seller ID or password.",
        )

    raw_token = secrets.token_urlsafe(32)
    session_row = SellerSession(
        seller_pk=seller.id,
        token_hash=hash_token(raw_token),
        expires_at=datetime.now(timezone.utc) + timedelta(days=SESSION_TTL_DAYS),
    )
    db.add(session_row)
    db.commit()

    return SellerSessionOut(
        token=raw_token,
        seller_id=seller.seller_id,
        display_name=seller.display_name,
    )


@app.get("/api/seller/me", response_model=SellerMeOut)
def seller_me(seller: Seller = Depends(require_seller)):
    """Return the currently signed-in seller profile."""
    return SellerMeOut(seller_id=seller.seller_id, display_name=seller.display_name)


@app.post("/api/seller/logout")
def seller_logout(
    authorization: Optional[str] = Header(default=None),
    db: Session = Depends(get_db),
):
    """Revoke the current seller session token."""
    raw_token = _extract_bearer_token(authorization)
    if raw_token:
        session_row = db.scalar(
            select(SellerSession).where(SellerSession.token_hash == hash_token(raw_token))
        )
        if session_row is not None:
            db.delete(session_row)
            db.commit()
    return {"logged_out": True}


@app.post("/api/seller/change-password")
def seller_change_password(
    payload: SellerPasswordChangeIn,
    seller: Seller = Depends(require_seller),
    db: Session = Depends(get_db),
):
    """Allow the signed-in seller to update their password."""
    if not verify_password(payload.current_password, seller.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )
    seller.password_hash = hash_password(payload.new_password)
    db.commit()
    return {"message": "Seller password updated successfully."}


@app.post("/api/admin/upload-image", status_code=status.HTTP_201_CREATED)
async def upload_shirt_image(
    file: UploadFile = File(...),
    _seller: Seller = Depends(require_seller),
):
    """Upload a shirt photo from the seller's device and return its public URL."""
    suffix = Path(file.filename or "").suffix.lower()
    if suffix not in ALLOWED_IMAGE_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please upload a JPG, PNG, or WEBP shirt photo.",
        )

    content = await file.read()
    if not content:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty.")
    if len(content) > MAX_IMAGE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail="Image must be 8 MB or smaller.",
        )

    filename = f"shirt-{secrets.token_hex(6)}{suffix}"
    target = SHIRT_UPLOADS_DIR / filename
    target.write_bytes(content)
    return {"image_url": f"/api/uploads/shirts/{filename}"}


@app.get("/api/admin/overview", response_model=AdminOverviewOut)
def get_admin_overview(
    _seller: Seller = Depends(require_seller),
    db: Session = Depends(get_db),
):
    """Return store metrics and recent customer orders for the seller dashboard."""
    total_shirts = db.scalar(select(func.count(Shirt.id))) or 0
    total_stock_units = db.scalar(select(func.coalesce(func.sum(ShirtVariant.stock_qty), 0))) or 0
    low_stock_variants = (
        db.scalar(
            select(func.count(ShirtVariant.id)).where(
                ShirtVariant.stock_qty > 0, ShirtVariant.stock_qty <= 4
            )
        )
        or 0
    )
    total_orders = db.scalar(select(func.count(Order.id))) or 0
    total_revenue_cents = (
        db.scalar(
            select(func.coalesce(func.sum(Order.total_cents), 0)).where(Order.status != "cancelled")
        )
        or 0
    )
    subscriber_count = db.scalar(select(func.count(NewsletterSubscriber.id))) or 0

    recent_orders = list(
        db.scalars(
            select(Order).options(selectinload(Order.items)).order_by(Order.id.desc()).limit(30)
        ).all()
    )

    return AdminOverviewOut(
        total_shirts=total_shirts,
        total_stock_units=total_stock_units,
        low_stock_variants=low_stock_variants,
        total_orders=total_orders,
        total_revenue_cents=total_revenue_cents,
        subscriber_count=subscriber_count,
        recent_orders=recent_orders,
    )


@app.post("/api/admin/shirts", response_model=ShirtOut, status_code=status.HTTP_201_CREATED)
def admin_create_shirt(
    payload: AdminShirtUpsert,
    _seller: Seller = Depends(require_seller),
    db: Session = Depends(get_db),
):
    """Publish a new shirt and its XS-XXL stock variants to the SQL database."""
    slug = _unique_slug(db, payload.name)
    shirt = Shirt(
        slug=slug,
        name=payload.name,
        subtitle=payload.subtitle,
        description=payload.description,
        price_cents=payload.price_rupees * 100,
        fabric=payload.fabric,
        fit=payload.fit,
        collar_style=payload.collar_style,
        color_name=payload.color_name,
        color_hex=payload.color_hex,
        category=payload.category,
        image_url=payload.image_url,
        is_featured=payload.is_featured,
        badge=payload.badge,
    )
    db.add(shirt)
    db.flush()

    for size in VALID_SIZES:
        qty = payload.stock.get(size, 0)
        sku = f"PTR-{shirt.id:02d}-{size}"
        shirt.variants.append(ShirtVariant(size=size, sku=sku, stock_qty=qty))

    db.commit()
    created = db.scalar(select(Shirt).options(selectinload(Shirt.variants)).where(Shirt.id == shirt.id))
    return created


@app.put("/api/admin/shirts/{shirt_id}", response_model=ShirtOut)
def admin_update_shirt(
    shirt_id: int,
    payload: AdminShirtUpsert,
    _seller: Seller = Depends(require_seller),
    db: Session = Depends(get_db),
):
    """Update an existing shirt's details, INR price, photo, and per-size stock."""
    shirt = db.scalar(select(Shirt).options(selectinload(Shirt.variants)).where(Shirt.id == shirt_id))
    if shirt is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Shirt not found.")

    shirt.name = payload.name
    shirt.subtitle = payload.subtitle
    shirt.description = payload.description
    shirt.price_cents = payload.price_rupees * 100
    shirt.fabric = payload.fabric
    shirt.fit = payload.fit
    shirt.collar_style = payload.collar_style
    shirt.color_name = payload.color_name
    shirt.color_hex = payload.color_hex
    shirt.category = payload.category
    shirt.image_url = payload.image_url
    shirt.is_featured = payload.is_featured
    shirt.badge = payload.badge

    existing_by_size = {v.size: v for v in shirt.variants}
    for size in VALID_SIZES:
        qty = payload.stock.get(size, existing_by_size.get(size).stock_qty if size in existing_by_size else 0)
        if size in existing_by_size:
            existing_by_size[size].stock_qty = qty
        else:
            shirt.variants.append(
                ShirtVariant(size=size, sku=f"PTR-{shirt.id:02d}-{size}", stock_qty=qty)
            )

    db.commit()
    updated = db.scalar(select(Shirt).options(selectinload(Shirt.variants)).where(Shirt.id == shirt.id))
    return updated


@app.delete("/api/admin/shirts/{shirt_id}")
def admin_delete_shirt(
    shirt_id: int,
    _seller: Seller = Depends(require_seller),
    db: Session = Depends(get_db),
):
    """Delete a shirt if it has no customer order history."""
    shirt = db.scalar(select(Shirt).where(Shirt.id == shirt_id))
    if shirt is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Shirt not found.")

    has_orders = db.scalar(select(OrderItem.id).where(OrderItem.shirt_id == shirt_id).limit(1))
    if has_orders is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This shirt already appears in placed customer orders. Edit its stock to 0 instead of deleting.",
        )

    db.delete(shirt)
    db.commit()
    return {"deleted": True, "shirt_id": shirt_id}


@app.patch("/api/admin/orders/{order_number}/status", response_model=OrderOut)
def admin_update_order_status(
    order_number: str,
    payload: AdminOrderStatusUpdate,
    _seller: Seller = Depends(require_seller),
    db: Session = Depends(get_db),
):
    """Update a customer order's fulfillment status."""
    cleaned = order_number.strip().upper()
    order = db.scalar(
        select(Order).options(selectinload(Order.items)).where(Order.order_number == cleaned)
    )
    if order is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")

    order.status = payload.status
    db.commit()
    db.refresh(order)
    return order
