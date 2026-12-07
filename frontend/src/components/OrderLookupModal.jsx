import React, { useEffect, useState } from "react";
import { X, Search } from "lucide-react";
import { formatPrice, lookupOrder } from "../api";

export default function OrderLookupModal({ isOpen, onClose, lastOrderNumber }) {
  const [query, setQuery] = useState(lastOrderNumber || "");
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen && lastOrderNumber) {
      setQuery(lastOrderNumber);
    }
  }, [isOpen, lastOrderNumber]);

  if (!isOpen) return null;

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setError("");
    setOrder(null);
    try {
      const data = await lookupOrder(query);
      setOrder(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label="Track Order" onClick={onClose}>
      <div className="modal-card modal-compact" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div>
            <span className="shirt-category">SQL Order Ledger</span>
            <h2 className="section-title" style={{ fontSize: 28 }}>
              Track Your Shirt Order
            </h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSearch} style={{ display: "flex", gap: 10 }}>
          <input
            className="input-field"
            placeholder="Enter order number (e.g. PTR-A1B2C3)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            required
          />
          <button type="submit" className="btn-primary" disabled={loading}>
            <Search size={14} />
            {loading ? "Finding..." : "Lookup"}
          </button>
        </form>

        {error && (
          <div className="alert-error" style={{ marginTop: 14 }}>
            {error}
          </div>
        )}

        {order && (
          <div
            style={{
              marginTop: 18,
              padding: 18,
              background: "var(--bg)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-sm)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
              <strong>{order.order_number}</strong>
              <span className="shirt-category">{order.status}</span>
            </div>
            <div style={{ fontSize: 13, color: "var(--ink-muted)", marginBottom: 12 }}>
              {order.customer_name} · {order.shipping_address}, {order.city}, {order.country}
            </div>
            {order.items.map((item) => (
              <div key={item.id} className="summary-row" style={{ fontSize: 13 }}>
                <span>
                  {item.shirt_name} ({item.size}) × {item.quantity}
                </span>
                <span>{formatPrice(item.unit_price_cents * item.quantity)}</span>
              </div>
            ))}
            <div className="summary-row summary-total" style={{ marginBottom: 0 }}>
              <span>Total</span>
              <span>{formatPrice(order.total_cents)}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
