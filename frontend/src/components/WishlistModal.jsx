import React from "react";
import { Heart, Trash2, X } from "lucide-react";
import { formatPrice } from "../api";

export default function WishlistModal({
  isOpen,
  shirts,
  onClose,
  onInspectShirt,
  onToggleWishlist,
}) {
  if (!isOpen) return null;

  return (
    <div
      className="overlay overlay-right"
      role="dialog"
      aria-modal="true"
      aria-label="Saved Shirts"
      onClick={onClose}
    >
      <div className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div>
            <h2 style={{ fontFamily: "var(--font-display)", fontSize: 26, margin: 0 }}>
              Saved Shirts
            </h2>
            <span style={{ fontSize: 12, color: "var(--ink-muted)" }}>
              {shirts.length} saved piece{shirts.length === 1 ? "" : "s"}
            </span>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="drawer-body">
          {shirts.length === 0 ? (
            <div style={{ textAlign: "center", padding: "56px 16px", color: "var(--ink-muted)" }}>
              <Heart size={30} style={{ margin: "0 auto 12px", opacity: 0.45 }} />
              <p style={{ margin: "0 0 16px" }}>
                Tap the heart on any shirt to save it to your wishlist.
              </p>
              <button type="button" className="btn-outline" onClick={onClose}>
                Explore Shirts
              </button>
            </div>
          ) : (
            shirts.map((shirt) => (
              <div key={shirt.id} className="cart-item">
                <img
                  src={shirt.image_url}
                  alt={shirt.name}
                  className="cart-thumb"
                  style={{ cursor: "pointer" }}
                  onClick={() => {
                    onClose();
                    onInspectShirt(shirt);
                  }}
                />
                <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                      <strong
                        style={{ fontSize: 14, cursor: "pointer" }}
                        onClick={() => {
                          onClose();
                          onInspectShirt(shirt);
                        }}
                      >
                        {shirt.name}
                      </strong>
                      <span style={{ fontSize: 14, fontWeight: 600 }}>
                        {formatPrice(shirt.price_cents)}
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 2 }}>
                      {shirt.fabric} · {shirt.fit} Fit
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginTop: 10,
                      gap: 10,
                    }}
                  >
                    <button
                      type="button"
                      className="btn-outline"
                      style={{ minHeight: 34, padding: "4px 12px", fontSize: 11 }}
                      onClick={() => {
                        onClose();
                        onInspectShirt(shirt);
                      }}
                    >
                      View Shirt
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleWishlist(shirt.id)}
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
      </div>
    </div>
  );
}
