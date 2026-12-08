import React, { useEffect, useState } from "react";
import { X, CheckCircle2 } from "lucide-react";
import { formatPrice, placeOrder } from "../api";

const FREE_SHIPPING_PAISE = 400000; // ₹4,000
const STANDARD_SHIPPING_PAISE = 19900; // ₹199

export default function CheckoutModal({ isOpen, items, currentUser, onClose, onOrderComplete }) {
  const [form, setForm] = useState({
    customer_name: "",
    customer_email: "",
    shipping_address: "",
    city: "",
    postal_code: "",
    country: "India",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  useEffect(() => {
    if (!isOpen || !currentUser || currentUser.role !== "customer") return;
    setForm((prev) => ({
      ...prev,
      customer_name: prev.customer_name || currentUser.display_name || "",
      customer_email: prev.customer_email || currentUser.email || "",
    }));
  }, [isOpen, currentUser]);

  if (!isOpen) return null;

  const subtotalCents = items.reduce((sum, i) => sum + i.priceCents * i.quantity, 0);
  const shippingCents = subtotalCents >= FREE_SHIPPING_PAISE ? 0 : STANDARD_SHIPPING_PAISE;
  const totalCents = subtotalCents + shippingCents;

  const handleClose = () => {
    setConfirmedOrder(null);
    setError("");
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const order = await placeOrder({
        ...form,
        items: items.map((item) => ({
          shirt_id: item.shirtId,
          size: item.size,
          quantity: item.quantity,
        })),
      });
      setConfirmedOrder(order);
      onOrderComplete(order);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label="Checkout" onClick={handleClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <span className="shirt-category">
            {confirmedOrder ? "Order Recorded in SQL" : "Pathroze Checkout"}
          </span>
          <button type="button" className="icon-btn" onClick={handleClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        {confirmedOrder ? (
          <div style={{ padding: "36px 32px", maxWidth: 640, margin: "0 auto" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
              <CheckCircle2 size={28} color="var(--success)" />
              <div>
                <h2 className="section-title" style={{ fontSize: 32 }}>
                  Thank You, {confirmedOrder.customer_name}
                </h2>
                <div style={{ fontSize: 13, color: "var(--ink-muted)" }}>
                  Order <strong>{confirmedOrder.order_number}</strong> is confirmed and SQL stock has
                  been updated.
                </div>
              </div>
            </div>

            <div
              style={{
                background: "var(--bg)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-sm)",
                padding: 18,
                marginTop: 20,
              }}
            >
              <div className="spec-label" style={{ marginBottom: 10 }}>
                Shirts Reserved
              </div>
              {confirmedOrder.items.map((line) => (
                <div key={line.id} className="summary-row" style={{ fontSize: 13 }}>
                  <span>
                    {line.shirt_name} · Size {line.size} × {line.quantity}
                  </span>
                  <span>{formatPrice(line.unit_price_cents * line.quantity)}</span>
                </div>
              ))}
              <div className="summary-row" style={{ fontSize: 13, marginTop: 8 }}>
                <span>Shipping</span>
                <span>
                  {confirmedOrder.shipping_cents === 0
                    ? "Complimentary"
                    : formatPrice(confirmedOrder.shipping_cents)}
                </span>
              </div>
              <div className="summary-row summary-total" style={{ marginBottom: 0 }}>
                <span>Total Paid</span>
                <span>{formatPrice(confirmedOrder.total_cents)}</span>
              </div>
            </div>

            <p style={{ fontSize: 13, color: "var(--ink-muted)", marginTop: 16 }}>
              Save your order code <strong>{confirmedOrder.order_number}</strong> to verify your
              order anytime via <em>Track Order</em>.
            </p>

            <button type="button" className="btn-primary" style={{ marginTop: 12 }} onClick={handleClose}>
              Return to Storefront
            </button>
          </div>
        ) : (
          <div className="checkout-grid">
            <form className="checkout-form-col" onSubmit={handleSubmit}>
              <h2 className="section-title" style={{ fontSize: 28, marginBottom: 18 }}>
                Shipping Details
              </h2>

              {error && (
                <div className="alert-error" style={{ marginBottom: 16 }}>
                  {error}
                </div>
              )}

              <div className="form-grid">
                <div className="form-group full">
                  <label className="form-label" htmlFor="chk-name">
                    Full Name
                  </label>
                  <input
                    id="chk-name"
                    required
                    className="input-field"
                    value={form.customer_name}
                    onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                    placeholder="Devdutt Sharma"
                  />
                </div>

                <div className="form-group full">
                  <label className="form-label" htmlFor="chk-email">
                    Email Address
                  </label>
                  <input
                    id="chk-email"
                    type="email"
                    required
                    className="input-field"
                    value={form.customer_email}
                    onChange={(e) => setForm({ ...form, customer_email: e.target.value })}
                    placeholder="aarav@example.in"
                  />
                </div>

                <div className="form-group full">
                  <label className="form-label" htmlFor="chk-addr">
                    Street / Flat / Landmark
                  </label>
                  <input
                    id="chk-addr"
                    required
                    className="input-field"
                    value={form.shipping_address}
                    onChange={(e) => setForm({ ...form, shipping_address: e.target.value })}
                    placeholder="12 Indiranagar 100 Feet Road"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="chk-city">
                    City &amp; State
                  </label>
                  <input
                    id="chk-city"
                    required
                    className="input-field"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="Bengaluru, Karnataka"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="chk-postal">
                    PIN Code
                  </label>
                  <input
                    id="chk-postal"
                    required
                    className="input-field"
                    value={form.postal_code}
                    onChange={(e) => setForm({ ...form, postal_code: e.target.value })}
                    placeholder="560001"
                  />
                </div>

                <div className="form-group full">
                  <label className="form-label" htmlFor="chk-country">
                    Country
                  </label>
                  <input
                    id="chk-country"
                    required
                    className="input-field"
                    value={form.country}
                    onChange={(e) => setForm({ ...form, country: e.target.value })}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn-primary"
                style={{ width: "100%", marginTop: 22 }}
                disabled={submitting || items.length === 0}
              >
                {submitting ? "Confirming in SQL..." : `Complete Order · ${formatPrice(totalCents)}`}
              </button>
            </form>

            <aside className="checkout-summary-col">
              <div className="spec-label" style={{ marginBottom: 14 }}>
                Order Summary
              </div>
              {items.map((item) => (
                <div
                  key={`${item.shirtId}-${item.size}`}
                  className="summary-row"
                  style={{ fontSize: 13, alignItems: "flex-start" }}
                >
                  <span>
                    {item.name} ({item.size}) × {item.quantity}
                  </span>
                  <strong>{formatPrice(item.priceCents * item.quantity)}</strong>
                </div>
              ))}
              <div className="summary-row" style={{ marginTop: 16 }}>
                <span>Subtotal</span>
                <span>{formatPrice(subtotalCents)}</span>
              </div>
              <div className="summary-row">
                <span>Shipping</span>
                <span>{shippingCents === 0 ? "Complimentary" : formatPrice(shippingCents)}</span>
              </div>
              <div className="summary-row summary-total">
                <span>Total</span>
                <span>{formatPrice(totalCents)}</span>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
