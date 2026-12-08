import React, { useMemo, useState } from "react";
import { Eye, Heart, Plus } from "lucide-react";
import { formatPrice } from "../api";

export default function ShirtCard({
  shirt,
  isWishlisted,
  onToggleWishlist,
  onInspect,
  onAddToBag,
}) {
  const firstInStock = useMemo(
    () => shirt.variants.find((v) => v.stock_qty > 0)?.size || shirt.variants[0]?.size || "M",
    [shirt]
  );
  const [selectedSize, setSelectedSize] = useState(firstInStock);

  const activeVariant = shirt.variants.find((v) => v.size === selectedSize);
  const totalStock = shirt.variants.reduce((acc, v) => acc + v.stock_qty, 0);

  const handleQuickAdd = () => {
    if (!activeVariant || activeVariant.stock_qty <= 0) return;
    onAddToBag(shirt, selectedSize, 1);
  };

  return (
    <article className="shirt-card">
      <div className="shirt-media" onClick={() => onInspect(shirt)}>
        <img src={shirt.image_url} alt={shirt.name} loading="lazy" />
        {shirt.badge && <span className="shirt-badge">{shirt.badge}</span>}
        <button
          type="button"
          className={`card-heart-btn ${isWishlisted ? "active" : ""}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist?.(shirt.id);
          }}
          aria-label={isWishlisted ? `Remove ${shirt.name} from wishlist` : `Save ${shirt.name} to wishlist`}
        >
          <Heart size={15} fill={isWishlisted ? "currentColor" : "none"} />
        </button>
      </div>

      <div className="shirt-body">
        <div className="shirt-top-row">
          <span className="shirt-category">
            {shirt.category} · {shirt.fit} Fit
          </span>
          <span className="shirt-price">{formatPrice(shirt.price_cents)}</span>
        </div>

        <h3 className="shirt-name" onClick={() => onInspect(shirt)}>
          {shirt.name}
        </h3>
        <p className="shirt-subtitle">{shirt.subtitle}</p>

        <div className="shirt-specs-row">
          <span
            className="color-dot"
            style={{ backgroundColor: shirt.color_hex }}
            title={shirt.color_name}
          />
          <span>{shirt.color_name}</span>
          <span>·</span>
          <span>{shirt.fabric}</span>
        </div>

        <div className="quick-sizes" role="group" aria-label={`Select size for ${shirt.name}`}>
          {shirt.variants.map((variant) => {
            const outOfStock = variant.stock_qty <= 0;
            return (
              <button
                key={variant.id}
                type="button"
                disabled={outOfStock}
                className={`size-chip ${selectedSize === variant.size ? "selected" : ""}`}
                onClick={() => setSelectedSize(variant.size)}
                title={outOfStock ? `${variant.size} Sold Out` : `${variant.stock_qty} in stock`}
              >
                {variant.size}
              </button>
            );
          })}
        </div>

        <div className="card-actions">
          <button
            type="button"
            className="btn-primary"
            disabled={totalStock === 0 || !activeVariant || activeVariant.stock_qty <= 0}
            onClick={handleQuickAdd}
          >
            <Plus size={14} />
            {activeVariant && activeVariant.stock_qty > 0
              ? `Add ${selectedSize} to Bag`
              : "Sold Out"}
          </button>
          <button
            type="button"
            className="btn-outline"
            onClick={() => onInspect(shirt)}
            aria-label={`Inspect ${shirt.name}`}
            title="View specifications and size guide"
          >
            <Eye size={15} />
          </button>
        </div>
      </div>
    </article>
  );
}
