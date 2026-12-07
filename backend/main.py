"""FastAPI application for Pathroze Clothes — exclusive shirt-only storefront API."""

from contextlib import asynccontextmanager
import secrets
from typing import List, Optional

from fastapi import Depends, FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from .database import Base, SessionLocal, engine, get_db
from .models import NewsletterSubscriber, Order, OrderItem, Shirt, ShirtVariant
from .schemas import (
    CatalogFiltersOut,
    NewsletterCreate,
    NewsletterOut,
    OrderCreate,
    OrderOut,
    ShirtOut,
    VALID_SIZES,
)
from .seed import seed_database

FREE_SHIPPING_THRESHOLD_CENTS = 400000  # ₹4,000.00 (in paise)
STANDARD_SHIPPING_CENTS = 19900         # ₹199.00 (in paise)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Ensure SQL tables exist and seed initial Pathroze shirts on startup."""
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_database(db)
    yield


app = FastAPI(
    title="Pathroze Clothes API",
    description="Backend API and SQL inventory engine for Pathroze Clothes — engineered exclusively for shirts.",
    version="1.0.0",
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
