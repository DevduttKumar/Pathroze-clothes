import React, { useEffect, useState } from "react";
import { LogOut, Package, X } from "lucide-react";
import { fetchCustomerOrders, formatPrice } from "../api";

export default function CustomerAccountModal({ isOpen, customer, onClose, onLogout }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen || !customer || customer.role !== "customer") return;
    setLoading(true);
    fetchCustomerOrders()
      .then((data) => setOrders(data))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, [isOpen, customer]);

  if (!isOpen || !customer || customer.role !== "customer") return null;

  return (
    <div
      className="overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Customer Account"
      onClick={onClose}
    >
      <div className="modal-card modal-compact" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 16,
          }}
        >
          <div>
            <span className="shirt-category">Customer Account · {customer.account_id}</span>
            <h2 className="section-title" style={{ fontSize: 28 }}>
              {customer.display_name}
            </h2>
            <div style={{ fontSize: 13, color: "var(--ink-muted)" }}>{customer.email}</div>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div style={{ marginTop: 18 }}>
          <div className="spec-label" style={{ marginBottom: 10 }}>
            Your Shirt Orders
          </div>

          {loading ? (
            <p style={{ fontSize: 13, color: "var(--ink-muted)" }}>Loading your orders...</p>
          ) : orders.length === 0 ? (
            <div
              style={{
                padding: 18,
                background: "var(--bg)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-sm)",
                fontSize: 13,
                color: "var(--ink-muted)",
                display: "flex",
                alignItems: "center",
                gap: 10,
              }}
            >
              <Package size={18} opacity={0.6} />
              <span>No orders placed under {customer.email} yet.</span>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10, maxHeight: 300, overflowY: "auto" }}>
              {orders.map((order) => (
                <div
                  key={order.id}
                  style={{
                    padding: 14,
                    background: "var(--bg)",
                    border: "1px solid var(--border)",
                    borderRadius: "var(--radius-sm)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <strong>{order.order_number}</strong>
                    <span className="shirt-category">{order.status}</span>
                  </div>
                  {order.items.map((item) => (
                    <div key={item.id} className="summary-row" style={{ fontSize: 13, marginBottom: 2 }}>
                      <span>
                        {item.shirt_name} ({item.size}) × {item.quantity}
                      </span>
                      <span>{formatPrice(item.unit_price_cents * item.quantity)}</span>
                    </div>
                  ))}
                  <div className="summary-row summary-total" style={{ marginBottom: 0, fontSize: 14 }}>
                    <span>Total</span>
                    <span>{formatPrice(order.total_cents)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 22 }}>
          <button type="button" className="btn-outline" onClick={onLogout}>
            <LogOut size={14} />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
}
