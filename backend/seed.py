"""Seed the Pathroze Clothes SQL database with Indian-crafted shirts and default seller account."""

import os

from sqlalchemy import select
from sqlalchemy.orm import Session

from .models import Seller, Shirt, ShirtVariant
from .security import hash_password

DEFAULT_SELLER_ID = os.getenv("PATHROZE_SELLER_ID", "pathroze-seller")
DEFAULT_SELLER_NAME = os.getenv("PATHROZE_SELLER_NAME", "Pathroze Owner")
DEFAULT_SELLER_PASSWORD = os.getenv("PATHROZE_SELLER_PASSWORD", "Pathroze@2026")

SHIRTS_SEED = [
    {
        "slug": "surat-supima-ivory-poplin",
        "name": "No. 01 Surat Supima Ivory Poplin",
        "subtitle": "2-ply 120s extra-long-staple cotton dress shirt",
        "description": (
            "Woven in Surat from 2-ply 120s extra-long-staple Supima cotton for a cool, crisp drape "
            "suited to humid Indian days and formal evenings alike. Finished with 22-stitches-per-inch "
            "single-needle seams, floating collar interlining, and mother-of-pearl buttons."
        ),
        "price_cents": 349900,  # ₹3,499
        "fabric": "100% Supima Cotton Poplin",
        "fit": "Tailored",
        "collar_style": "Architectural Spread",
        "color_name": "Kora Ivory",
        "color_hex": "#F3EFE6",
        "category": "Dress",
        "image_url": "/images/shirt-ivory-poplin.jpg",
        "is_featured": True,
        "badge": "Bestseller",
        "stock": {"XS": 6, "S": 12, "M": 16, "L": 14, "XL": 8, "XXL": 4},
    },
    {
        "slug": "ahmedabad-selvedge-oxford",
        "name": "No. 02 Ahmedabad Selvedge Oxford",
        "subtitle": "Shuttle-loomed heritage charcoal oxford",
        "description": (
            "Slow-woven on vintage shuttle looms in Ahmedabad for subtle slub texture that softens with "
            "every wash. Features an unlined soft-roll button-down collar, box-pleat yoke, and gusseted hem."
        ),
        "price_cents": 389900,  # ₹3,899
        "fabric": "Shuttle-Loomed Selvedge Oxford",
        "fit": "Tailored",
        "collar_style": "Soft-Roll Button-Down",
        "color_name": "Surma Charcoal",
        "color_hex": "#3B3D40",
        "category": "Oxford",
        "image_url": "/images/shirt-charcoal-oxford.jpg",
        "is_featured": True,
        "badge": "Signature",
        "stock": {"XS": 4, "S": 9, "M": 14, "L": 11, "XL": 7, "XXL": 3},
    },
    {
        "slug": "kutch-breeze-camp-linen",
        "name": "No. 03 Kutch Breeze Camp Linen",
        "subtitle": "Breathable summer flax half-sleeve shirt",
        "description": (
            "Spun from airy long-line flax linen and enzyme-washed for effortless comfort in peak Indian "
            "summers. Cut with an open camp collar, straight vented hem, and relaxed shoulder line."
        ),
        "price_cents": 329900,  # ₹3,299
        "fabric": "100% Breathable Flax Linen",
        "fit": "Relaxed",
        "collar_style": "Open Camp Collar",
        "color_name": "Mehndi Olive",
        "color_hex": "#6E7358",
        "category": "Linen",
        "image_url": "/images/shirt-olive-linen.jpg",
        "is_featured": True,
        "badge": "Summer Essential",
        "stock": {"XS": 5, "S": 10, "M": 12, "L": 9, "XL": 6, "XXL": 2},
    },
    {
        "slug": "jaipur-terracotta-overshirt",
        "name": "No. 04 Jaipur Terracotta Overshirt",
        "subtitle": "320gsm sandstone-dyed brushed cotton twill",
        "description": (
            "Inspired by Jaipur's terracotta architecture, this substantial outer shirt layers cleanly over "
            "lightweight tees or poplin shirts. Crafted in a boxy cut from double-brushed Indian cotton twill "
            "with twin mitered pockets and corozo buttons."
        ),
        "price_cents": 449900,  # ₹4,499
        "fabric": "320gsm Brushed Cotton Twill",
        "fit": "Boxy",
        "collar_style": "Structured Point Collar",
        "color_name": "Jaipur Terracotta",
        "color_hex": "#9C523B",
        "category": "Overshirt",
        "image_url": "/images/shirt-terracotta-twill.jpg",
        "is_featured": True,
        "badge": "Craft Edition",
        "stock": {"XS": 3, "S": 7, "M": 10, "L": 8, "XL": 5, "XXL": 0},
    },
    {
        "slug": "pondicherry-indigo-chambray",
        "name": "No. 05 Pondicherry Indigo Chambray",
        "subtitle": "Coastal-washed natural slate chambray",
        "description": (
            "A modern take on Indian indigo-dyed workwear. Rope-dyed warp yarns meet unbleached weft "
            "for rich tonal depth, balanced by clean concealed-stitch plackets and smoked shell buttons."
        ),
        "price_cents": 369900,  # ₹3,699
        "fabric": "Natural Indigo Chambray",
        "fit": "Relaxed",
        "collar_style": "Classic Point Collar",
        "color_name": "Neel Slate",
        "color_hex": "#5E7182",
        "category": "Chambray",
        "image_url": "/images/shirt-slate-chambray.jpg",
        "is_featured": True,
        "badge": "Artisan",
        "stock": {"XS": 5, "S": 8, "M": 13, "L": 11, "XL": 6, "XXL": 4},
    },
]


def seed_database(db: Session) -> int:
    """Populate initial shirts and default seller account if missing. Returns shirts created."""
    existing_seller = db.scalar(select(Seller.id).limit(1))
    if existing_seller is None:
        db.add(
            Seller(
                seller_id=DEFAULT_SELLER_ID.strip().lower(),
                display_name=DEFAULT_SELLER_NAME,
                password_hash=hash_password(DEFAULT_SELLER_PASSWORD),
            )
        )
        db.commit()

    existing = db.scalar(select(Shirt.id).limit(1))
    if existing is not None:
        return 0

    created = 0
    for idx, item in enumerate(SHIRTS_SEED, start=1):
        shirt = Shirt(
            slug=item["slug"],
            name=item["name"],
            subtitle=item["subtitle"],
            description=item["description"],
            price_cents=item["price_cents"],
            fabric=item["fabric"],
            fit=item["fit"],
            collar_style=item["collar_style"],
            color_name=item["color_name"],
            color_hex=item["color_hex"],
            category=item["category"],
            image_url=item["image_url"],
            is_featured=item["is_featured"],
            badge=item["badge"],
        )
        for size, qty in item["stock"].items():
            sku = f"PTR-{idx:02d}-{size}"
            shirt.variants.append(ShirtVariant(size=size, sku=sku, stock_qty=qty))
        db.add(shirt)
        created += 1

    db.commit()
    return created
