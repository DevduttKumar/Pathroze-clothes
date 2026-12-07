import React from "react";

export default function Footer({ isSeller, onOpenOrderLookup, onOpenSellerPortal }) {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="brand-title" style={{ color: "#f8f6f2" }}>
              PATHROZE
            </div>
            <p style={{ fontSize: 13, color: "rgba(233, 228, 220, 0.72)", maxWidth: 360, marginTop: 12 }}>
              An Indian single-category shirt atelier. No trousers, no footwear—only finely woven
              shirts tailored in India for everyday comfort. All prices in INR (₹) inclusive of GST.
            </p>
          </div>

          <div>
            <div className="spec-label" style={{ color: "#e4cbbd", marginBottom: 12 }}>
              Navigation
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 13 }}>
              <a href="#collection" style={{ color: "inherit", textDecoration: "none" }}>
                Shirt Collection
              </a>
              <a href="#craft" style={{ color: "inherit", textDecoration: "none" }}>
                Indian Craft &amp; Fabrics
              </a>
              <button
                type="button"
                onClick={onOpenOrderLookup}
                style={{
                  background: "none",
                  border: "none",
                  padding: 0,
                  textAlign: "left",
                  color: "inherit",
                }}
              >
                Track Order
              </button>
            </div>
          </div>

          <div>
            <div className="spec-label" style={{ color: "#e4cbbd", marginBottom: 12 }}>
              Platform &amp; Dispatch
            </div>
            <div style={{ fontSize: 13, color: "rgba(233, 228, 220, 0.78)", lineHeight: 1.8 }}>
              Frontend: React + Vite
              <br />
              Backend: Python + FastAPI + SQL
              <br />
              Pan-India Dispatch · MRP incl. of taxes
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Pathroze Clothes India. All rights reserved.</span>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 16 }}>
            <span>Made in India · Shirts Only Atelier</span>
            <button
              type="button"
              onClick={onOpenSellerPortal}
              style={{
                background: "none",
                border: "none",
                padding: 0,
                fontSize: 12,
                color: "rgba(233, 228, 220, 0.52)",
                textDecoration: "underline",
              }}
            >
              {isSeller ? "Seller Studio" : "Seller Login"}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
