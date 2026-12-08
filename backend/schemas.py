"""Pydantic request and response schemas for the Pathroze Clothes API."""

import re
from datetime import datetime
from typing import Dict, List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
VALID_SIZES = ("XS", "S", "M", "L", "XL", "XXL")


class ShirtVariantOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    size: str
    sku: str
    stock_qty: int


class ShirtOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    name: str
    subtitle: str
    description: str
    price_cents: int
    fabric: str
    fit: str
    collar_style: str
    color_name: str
    color_hex: str
    category: str
    image_url: str
    is_featured: bool
    badge: Optional[str] = None
    variants: List[ShirtVariantOut]


class CatalogFiltersOut(BaseModel):
    categories: List[str]
    fits: List[str]
    fabrics: List[str]
    sizes: List[str]


class OrderItemCreate(BaseModel):
    shirt_id: int = Field(..., gt=0)
    size: Literal["XS", "S", "M", "L", "XL", "XXL"]
    quantity: int = Field(..., ge=1, le=20)


class OrderCreate(BaseModel):
    customer_name: str = Field(..., min_length=2, max_length=140)
    customer_email: str = Field(..., min_length=5, max_length=160)
    shipping_address: str = Field(..., min_length=5, max_length=240)
    city: str = Field(..., min_length=2, max_length=100)
    postal_code: str = Field(..., min_length=2, max_length=40)
    country: str = Field(..., min_length=2, max_length=80)
    items: List[OrderItemCreate] = Field(..., min_length=1)

    @field_validator("customer_email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        cleaned = value.strip().lower()
        if not EMAIL_REGEX.match(cleaned):
            raise ValueError("Please enter a valid email address.")
        return cleaned

    @field_validator("customer_name", "shipping_address", "city", "postal_code", "country")
    @classmethod
    def strip_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank.")
        return cleaned


class OrderItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    shirt_id: int
    variant_id: int
    shirt_name: str
    size: str
    unit_price_cents: int
    quantity: int


class OrderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    order_number: str
    customer_name: str
    customer_email: str
    shipping_address: str
    city: str
    postal_code: str
    country: str
    subtotal_cents: int
    shipping_cents: int
    total_cents: int
    status: str
    created_at: datetime
    items: List[OrderItemOut]


class NewsletterCreate(BaseModel):
    email: str = Field(..., min_length=5, max_length=160)

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        cleaned = value.strip().lower()
        if not EMAIL_REGEX.match(cleaned):
            raise ValueError("Please enter a valid email address.")
        return cleaned


class NewsletterOut(BaseModel):
    email: str
    message: str


SizeKey = Literal["XS", "S", "M", "L", "XL", "XXL"]


class AdminShirtUpsert(BaseModel):
    name: str = Field(..., min_length=2, max_length=160)
    subtitle: str = Field(..., min_length=2, max_length=200)
    description: str = Field(..., min_length=10, max_length=2000)
    price_rupees: int = Field(..., ge=100, le=500000)
    fabric: str = Field(..., min_length=2, max_length=120)
    fit: str = Field(..., min_length=2, max_length=60)
    collar_style: str = Field(..., min_length=2, max_length=80)
    color_name: str = Field(..., min_length=2, max_length=60)
    color_hex: str = Field(default="#1F2B3A", min_length=4, max_length=16)
    category: str = Field(..., min_length=2, max_length=60)
    image_url: str = Field(..., min_length=2, max_length=255)
    is_featured: bool = True
    badge: Optional[str] = Field(default=None, max_length=40)
    stock: Dict[SizeKey, int] = Field(default_factory=dict)

    @field_validator(
        "name",
        "subtitle",
        "description",
        "fabric",
        "fit",
        "collar_style",
        "color_name",
        "color_hex",
        "category",
        "image_url",
    )
    @classmethod
    def clean_required_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("This field cannot be blank.")
        return cleaned

    @field_validator("badge")
    @classmethod
    def clean_badge(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None

    @field_validator("stock")
    @classmethod
    def validate_stock(cls, value: Dict[SizeKey, int]) -> Dict[SizeKey, int]:
        for size, qty in value.items():
            if qty < 0 or qty > 9999:
                raise ValueError(f"Stock for {size} must be between 0 and 9999.")
        return value


class AdminOrderStatusUpdate(BaseModel):
    status: Literal["confirmed", "packed", "shipped", "delivered", "cancelled"]


class AdminOverviewOut(BaseModel):
    total_shirts: int
    total_stock_units: int
    low_stock_variants: int
    total_orders: int
    total_revenue_cents: int
    subscriber_count: int
    recent_orders: List[OrderOut]


class SellerLoginIn(BaseModel):
    seller_id: str = Field(..., min_length=2, max_length=80)
    password: str = Field(..., min_length=4, max_length=128)

    @field_validator("seller_id")
    @classmethod
    def clean_seller_id(cls, value: str) -> str:
        return value.strip().lower()


class SellerMeOut(BaseModel):
    seller_id: str
    display_name: str


class SellerSessionOut(BaseModel):
    token: str
    seller_id: str
    display_name: str


class SellerPasswordChangeIn(BaseModel):
    current_password: str = Field(..., min_length=4, max_length=128)
    new_password: str = Field(..., min_length=6, max_length=128)


class UnifiedLoginIn(BaseModel):
    identifier: str = Field(..., min_length=2, max_length=160)
    password: str = Field(..., min_length=4, max_length=128)

    @field_validator("identifier")
    @classmethod
    def clean_identifier(cls, value: str) -> str:
        cleaned = value.strip().lower()
        if not cleaned:
            raise ValueError("Please enter your ID or email.")
        return cleaned


class CustomerRegisterIn(BaseModel):
    customer_id: str = Field(..., min_length=3, max_length=60)
    full_name: str = Field(..., min_length=2, max_length=140)
    email: str = Field(..., min_length=5, max_length=160)
    password: str = Field(..., min_length=6, max_length=128)

    @field_validator("customer_id")
    @classmethod
    def clean_customer_id(cls, value: str) -> str:
        cleaned = value.strip().lower()
        if not re.match(r"^[a-z0-9._-]+$", cleaned):
            raise ValueError("Customer ID can use letters, numbers, dots, dashes, or underscores.")
        return cleaned

    @field_validator("full_name")
    @classmethod
    def clean_full_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Please enter your full name.")
        return cleaned

    @field_validator("email")
    @classmethod
    def validate_customer_email(cls, value: str) -> str:
        cleaned = value.strip().lower()
        if not EMAIL_REGEX.match(cleaned):
            raise ValueError("Please enter a valid email address.")
        return cleaned


class AuthAccountOut(BaseModel):
    role: Literal["seller", "customer"]
    account_id: str
    display_name: str
    email: Optional[str] = None


class AuthSessionOut(AuthAccountOut):
    token: str
