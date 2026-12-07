"""Pydantic request and response schemas for the Pathroze Clothes API."""

import re
from datetime import datetime
from typing import List, Literal, Optional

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
