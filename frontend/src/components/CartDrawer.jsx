import React from "react";
import { X, Trash2, ArrowRight, ShoppingBag } from "lucide-react";
import { formatPrice } from "../api";

const FREE_SHIPPING_PAISE = 400000; // ₹4,000
const STANDARD_SHIPPING_PAISE = 19900; // ₹199

export default function CartDrawer({
  isOpen,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onCheckout,
}) {
  if (!isOpen) return null;

  const subtotalCents = items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);
  const shippingCents =
    items.length === 0 ? 0 : subtotalCents >= FREE_SHIPPING_PAISE ? 0 : STANDARD_SHIPPING_PAISE;
  const remainingForFree = Math.max(0, FREE_SHIPPING_PAISE - subtotalCents);
  const progressPct = Math.min(100, (subtotalCents / FREE_SHIPPING_PAISE) * 100);

  return (
    <div
      className="overlay overlay-right"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
      onClick={onClose}
    >
      <div className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div>
            <h2 style={{ fontFamily: "var(--font-display)", fontSize: 26, margin: 0 }}>
              Your Shirt Bag
            </h2>
            <span style={{ fontSize: 12, color: "var(--ink-muted)" }}>
              {items.reduce((sum, i) => sum + i.quantity, 0)} piece(s) selected
            </span>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close bag">
            <X size={16} />
          </button>
        </div>

        <div className="drawer-body">
          <div className="shipping-meter">
            {remainingForFree === 0 && items.length > 0 ? (
              <span>Complimentary express shipping unlocked.</span>
            ) : (
              <span>
                Add <strong>{formatPrice(remainingForFree)}</strong> more in shirts for
                complimentary shipping.
              </span>
            )}
            <div className="meter-track">
              <div className="meter-fill" style={{ width: `${progressPct}%` }} />
            </div>
          </div>

          {items.length === 0 ? (
            <div style={{ textAlign: "center", padding: "56px 16px", color: "var(--ink-muted)" }}>
              <ShoppingBag size={32} style={{ margin: "0 auto 12px", opacity: 0.45 }} />
              <p style={{ margin: "0 0 16px" }}>Your shirt bag is currently empty.</p>
              <button type="button" className="btn-outline" onClick={onClose}>
                Browse Shirts
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div key={`${item.shirtId}-${item.size}`} className="cart-item">
                <img src={item.imageUrl} alt={item.name} className="cart-thumb" />
                <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                      <strong style={{ fontSize: 14 }}>{item.name}</strong>
                      <span style={{ fontSize: 14, fontWeight: 600 }}>
                        {formatPrice(item.priceCents * item.quantity)}
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 2 }}>
                      Size {item.size} · {item.colorName}
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginTop: 10,
                    }}
                  >
                    <div className="qty-stepper">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.shirtId, item.size, item.quantity - 1)}
                        aria-label="Decrease quantity"
                      >
                        −
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.shirtId, item.size, item.quantity + 1)}
                        disabled={item.quantity >= item.maxStock}
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.shirtId, item.size)}
                      style={{
                        background: "none",
                        border: "none",
                        color: "var(--ink-muted)",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                        fontSize: 12,
                      }}
                    >
                      <Trash2 size={13} />
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="drawer-footer">
            <div className="summary-row">
              <span>Subtotal</span>
              <span>{formatPrice(subtotalCents)}</span>
            </div>
            <div className="summary-row">
              <span>Shipping</span>
              <span>{shippingCents === 0 ? "Complimentary" : formatPrice(shippingCents)}</span>
            </div>
            <div className="summary-row summary-total">
              <span>Total</span>
              <span>{formatPrice(subtotalCents + shippingCents)}</span>
            </div>
            <button type="button" className="btn-primary" style={{ width: "100%" }} onClick={onCheckout}>
              Proceed to Checkout
              <ArrowRight size={15} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
