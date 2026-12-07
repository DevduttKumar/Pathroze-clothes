import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  Maximize2,
  Ruler,
  ShoppingBag,
  X,
} from "lucide-react";
import { formatPrice } from "../api";

const SIZE_CHART = [
  { size: "XS (36)", chest: '37.5"', shoulder: '16.8"', sleeve: '24.5"', length: '28.0"' },
  { size: "S (38)", chest: '39.5"', shoulder: '17.4"', sleeve: '25.0"', length: '28.5"' },
  { size: "M (40)", chest: '41.5"', shoulder: '18.0"', sleeve: '25.5"', length: '29.3"' },
  { size: "L (42)", chest: '44.0"', shoulder: '18.8"', sleeve: '26.1"', length: '30.0"' },
  { size: "XL (44)", chest: '46.5"', shoulder: '19.5"', sleeve: '26.6"', length: '30.8"' },
  { size: "XXL (46)", chest: '49.0"', shoulder: '20.2"', sleeve: '27.0"', length: '31.3"' },
];

export default function ShirtModal({ shirt, bagCount, onOpenBag, onClose, onAddToBag }) {
  const [selectedSize, setSelectedSize] = useState("M");
  const [quantity, setQuantity] = useState(1);
  const [showGuide, setShowGuide] = useState(false);

  // Full-screen shirt image zoom state
  const [zoomOpen, setZoomOpen] = useState(false);
  const [zoomScale, setZoomScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0, moved: false });

  useEffect(() => {
    if (!shirt) return;
    const firstAvailable =
      shirt.variants.find((v) => v.stock_qty > 0)?.size || shirt.variants[0]?.size || "M";
    setSelectedSize(firstAvailable);
    setQuantity(1);
    setShowGuide(false);
    setZoomOpen(false);
    setZoomScale(1);
    setPan({ x: 0, y: 0 });
  }, [shirt]);

  useEffect(() => {
    if (!shirt) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        if (zoomOpen) {
          setZoomOpen(false);
          setZoomScale(1);
          setPan({ x: 0, y: 0 });
        } else {
          onClose();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [shirt, zoomOpen, onClose]);

  if (!shirt) return null;

  const activeVariant = shirt.variants.find((v) => v.size === selectedSize);
  const maxStock = activeVariant ? activeVariant.stock_qty : 0;

  const handleAdd = () => {
    if (maxStock <= 0) return;
    onAddToBag(shirt, selectedSize, Math.min(quantity, maxStock));
  };

  const openFullScreenZoom = () => {
    setZoomScale(1.65);
    setPan({ x: 0, y: 0 });
    setZoomOpen(true);
  };

  const closeFullScreenZoom = () => {
    setZoomOpen(false);
    setZoomScale(1);
    setPan({ x: 0, y: 0 });
  };

  const updateZoomScale = (next) => {
    const clamped = Math.min(3.5, Math.max(1, Number(next.toFixed(2))));
    setZoomScale(clamped);
    if (clamped === 1) {
      setPan({ x: 0, y: 0 });
    }
  };

  const handlePointerDown = (e) => {
    if (zoomScale <= 1) {
      dragStartRef.current = { x: e.clientX, y: e.clientY, panX: 0, panY: 0, moved: false };
      return;
    }
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
      moved: false,
    };
  };

  const handlePointerMove = (e) => {
    if (!isDragging || zoomScale <= 1) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      dragStartRef.current.moved = true;
    }
    setPan({
      x: dragStartRef.current.panX + dx,
      y: dragStartRef.current.panY + dy,
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  const handleZoomImageClick = () => {
    if (dragStartRef.current.moved) return;
    if (zoomScale < 2) {
      updateZoomScale(2.5);
    } else {
      updateZoomScale(1);
    }
  };

  const handleWheelZoom = (e) => {
    const delta = e.deltaY < 0 ? 0.3 : -0.3;
    updateZoomScale(zoomScale + delta);
  };

  return (
    <>
      <div
        className="product-page-fullscreen"
        role="dialog"
        aria-modal="true"
        aria-label={`${shirt.name} Product Details`}
      >
        {/* Full-screen product page header */}
        <header className="product-page-header">
          <button type="button" className="product-back-btn" onClick={onClose}>
            <ArrowLeft size={17} />
            <span>All Shirts</span>
          </button>

          <div className="product-page-crumb">
            <span>PATHROZE</span>
            <span aria-hidden="true">·</span>
            <span>{shirt.category} Shirt</span>
          </div>

          <button type="button" className="bag-button" onClick={onOpenBag} aria-label="Open Bag">
            <ShoppingBag size={16} />
            <span className="bag-label">Bag</span>
            <span className="bag-count">{bagCount}</span>
          </button>
        </header>

        {/* Full-screen two-column product details & price */}
        <div className="product-page-body">
          <div className="product-page-grid">
            <div className="product-showcase-col">
              <button
                type="button"
                className="product-image-trigger"
                onClick={openFullScreenZoom}
                aria-label={`Open full-screen zoomed view of ${shirt.name}`}
              >
                <img src={shirt.image_url} alt={shirt.name} />
                {shirt.badge && <span className="shirt-badge">{shirt.badge}</span>}
                <span className="zoom-hint-pill">
                  <Maximize2 size={13} />
                  Click shirt for full-screen zoom
                </span>
              </button>
            </div>

            <div className="product-info-col">
              <div className="product-meta-top">
                <span className="shirt-category">
                  {shirt.category} · {shirt.fit} Fit
                </span>
                <span className="product-sku">SKU {activeVariant?.sku || "—"}</span>
              </div>

              <h1 className="product-page-title">{shirt.name}</h1>
              <p className="product-page-subtitle">{shirt.subtitle}</p>

              <div className="product-price-block">
                <span className="product-price-main">{formatPrice(shirt.price_cents)}</span>
                <span className="product-tax-note">
                  MRP incl. of all taxes · Free Pan-India shipping over ₹4,000
                </span>
              </div>

              <p className="product-description">{shirt.description}</p>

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

              <div className="product-buy-bar">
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

      {/* Full-screen shirt image zoom viewer */}
      {zoomOpen && (
        <div
          className="zoom-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`Full-screen zoomed image of ${shirt.name}`}
        >
          <button
            type="button"
            className="zoom-close-floating"
            onClick={closeFullScreenZoom}
            aria-label="Close full-screen zoom"
          >
            <X size={18} />
          </button>

          <div
            className={`zoom-stage ${zoomScale > 1 ? "can-pan" : ""}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onWheel={handleWheelZoom}
          >
            <img
              src={shirt.image_url}
              alt={`${shirt.name} full-screen zoomed view`}
              draggable={false}
              onClick={handleZoomImageClick}
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoomScale})`,
                transition: isDragging ? "none" : "transform 0.22s ease",
              }}
            />
          </div>
        </div>
      )}
    </>
  );
}
