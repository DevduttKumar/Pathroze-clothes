import React, { useEffect, useState } from "react";
import { X, Ruler, Check } from "lucide-react";
import { formatPrice } from "../api";

const SIZE_CHART = [
  { size: "XS (36)", chest: '37.5"', shoulder: '16.8"', sleeve: '24.5"', length: '28.0"' },
  { size: "S (38)", chest: '39.5"', shoulder: '17.4"', sleeve: '25.0"', length: '28.5"' },
  { size: "M (40)", chest: '41.5"', shoulder: '18.0"', sleeve: '25.5"', length: '29.3"' },
  { size: "L (42)", chest: '44.0"', shoulder: '18.8"', sleeve: '26.1"', length: '30.0"' },
  { size: "XL (44)", chest: '46.5"', shoulder: '19.5"', sleeve: '26.6"', length: '30.8"' },
  { size: "XXL (46)", chest: '49.0"', shoulder: '20.2"', sleeve: '27.0"', length: '31.3"' },
];

export default function ShirtModal({ shirt, onClose, onAddToBag }) {
  const [selectedSize, setSelectedSize] = useState("M");
  const [quantity, setQuantity] = useState(1);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    if (!shirt) return;
    const firstAvailable =
      shirt.variants.find((v) => v.stock_qty > 0)?.size || shirt.variants[0]?.size || "M";
    setSelectedSize(firstAvailable);
    setQuantity(1);
    setShowGuide(false);
  }, [shirt]);

  if (!shirt) return null;

  const activeVariant = shirt.variants.find((v) => v.size === selectedSize);
  const maxStock = activeVariant ? activeVariant.stock_qty : 0;

  const handleAdd = () => {
    if (maxStock <= 0) return;
    onAddToBag(shirt, selectedSize, Math.min(quantity, maxStock));
    onClose();
  };

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={shirt.name} onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <span className="shirt-category">
            {shirt.category} Shirt · SKU {activeVariant?.sku || "—"}
          </span>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="detail-grid">
          <div className="detail-image-wrap">
            <img src={shirt.image_url} alt={shirt.name} />
          </div>

          <div className="detail-body">
            <div>
              <h2 className="section-title" style={{ fontSize: 34 }}>
                {shirt.name}
              </h2>
              <p style={{ color: "var(--ink-muted)", margin: "6px 0 0" }}>{shirt.subtitle}</p>
            </div>

            <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
              <span style={{ fontSize: 22, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                {formatPrice(shirt.price_cents)}
              </span>
              <span style={{ fontSize: 12, color: "var(--ink-muted)" }}>
                MRP incl. of all taxes
              </span>
            </div>

            <p style={{ margin: 0, color: "var(--ink-muted)", fontSize: 14 }}>{shirt.description}</p>

            <div className="spec-table">
              <div>
                <div className="spec-label">Fabric</div>
                <div>{shirt.fabric}</div>
              </div>
              <div>
                <div className="spec-label">Silhouette</div>
                <div>{shirt.fit} Fit</div>
              </div>
              <div>
                <div className="spec-label">Collar Architecture</div>
                <div>{shirt.collar_style}</div>
              </div>
              <div>
                <div className="spec-label">Colorway</div>
                <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <span className="color-dot" style={{ backgroundColor: shirt.color_hex }} />
                  {shirt.color_name}
                </div>
              </div>
            </div>

            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 8,
                }}
              >
                <span className="form-label">Select Size</span>
                <button
                  type="button"
                  onClick={() => setShowGuide((prev) => !prev)}
                  style={{
                    background: "none",
                    border: "none",
                    padding: 0,
                    fontSize: 12,
                    color: "var(--accent)",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                  }}
                >
                  <Ruler size={13} />
                  {showGuide ? "Hide Size Guide" : "Shirt Size Guide"}
                </button>
              </div>

              <div className="quick-sizes" style={{ marginBottom: 8 }}>
                {shirt.variants.map((variant) => (
                  <button
                    key={variant.id}
                    type="button"
                    disabled={variant.stock_qty <= 0}
                    className={`size-chip ${selectedSize === variant.size ? "selected" : ""}`}
                    onClick={() => {
                      setSelectedSize(variant.size);
                      setQuantity(1);
                    }}
                  >
                    {variant.size}
                  </button>
                ))}
              </div>

              {activeVariant && (
                <div
                  className={`stock-note ${
                    maxStock === 0 ? "stock-out" : maxStock <= 4 ? "stock-low" : "stock-ok"
                  }`}
                >
                  {maxStock === 0
                    ? `Size ${selectedSize} is currently sold out`
                    : maxStock <= 4
                      ? `Low stock in SQL inventory — only ${maxStock} left in ${selectedSize}`
                      : `In stock (${maxStock} ready to ship in ${selectedSize})`}
                </div>
              )}

              {showGuide && (
                <div className="table-scroll">
                  <table className="size-guide-table" aria-label="Pathroze Shirt Measurements">
                    <thead>
                      <tr>
                        <th>Size</th>
                        <th>Chest</th>
                        <th>Shoulder</th>
                        <th>Sleeve</th>
                        <th>Back Length</th>
                      </tr>
                    </thead>
                    <tbody>
                      {SIZE_CHART.map((row) => (
                        <tr key={row.size}>
                          <td>
                            <strong>{row.size}</strong>
                          </td>
                          <td>{row.chest}</td>
                          <td>{row.shoulder}</td>
                          <td>{row.sleeve}</td>
                          <td>{row.length}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: "auto" }}>
              <div className="qty-stepper" aria-label="Quantity">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                >
                  −
                </button>
                <span>{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, maxStock), q + 1))}
                  disabled={quantity >= maxStock}
                >
                  +
                </button>
              </div>

              <button
                type="button"
                className="btn-primary"
                style={{ flex: 1 }}
                disabled={maxStock <= 0}
                onClick={handleAdd}
              >
                <Check size={15} />
                {maxStock > 0
                  ? `Add to Bag · ${formatPrice(shirt.price_cents * quantity)}`
                  : "Unavailable"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
