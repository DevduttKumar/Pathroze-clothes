import React, { useState } from "react";
import { ShoppingBag, Search, Menu, X, Store } from "lucide-react";

export default function Navbar({ bagCount, isSeller, onOpenBag, onOpenOrderLookup, onOpenAdmin }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleTrackOrder = () => {
    setMobileMenuOpen(false);
    onOpenOrderLookup();
  };

  const handleOpenAdmin = () => {
    setMobileMenuOpen(false);
    onOpenAdmin();
  };

  return (
    <header className="site-header">
      <div className="announcement-bar">
        Pathroze Clothes India · Exclusively Shirts · Free Pan-India Shipping Over ₹4,000
      </div>
      <div className="container header-inner">
        <div className="header-left">
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <a href="#top" className="brand-mark" onClick={() => setMobileMenuOpen(false)}>
            <span className="brand-title">PATHROZE</span>
            <span className="brand-sub">India · Shirt Atelier</span>
          </a>
        </div>

        <nav className="nav-links" aria-label="Primary Navigation">
          <a href="#collection" className="nav-link">
            Shirts
          </a>
          <a href="#craft" className="nav-link">
            Craft &amp; Fabrics
          </a>
          <button type="button" className="nav-link" onClick={onOpenOrderLookup}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <Search size={13} />
              Track Order
            </span>
          </button>
          {isSeller && (
            <button type="button" className="nav-link nav-admin-pill" onClick={onOpenAdmin}>
              <Store size={13} />
              <span>Seller Studio</span>
            </button>
          )}
        </nav>

        <button type="button" className="bag-button" onClick={onOpenBag} aria-label="Open Shopping Bag">
          <ShoppingBag size={16} />
          <span className="bag-label">Bag</span>
          <span className="bag-count">{bagCount}</span>
        </button>
      </div>

      {mobileMenuOpen && (
        <nav className="mobile-nav-panel" aria-label="Mobile Navigation">
          <a
            href="#collection"
            className="mobile-nav-link"
            onClick={() => setMobileMenuOpen(false)}
          >
            <span>Shirt Collection</span>
            <span className="mobile-nav-hint">Shop All</span>
          </a>
          <a
            href="#craft"
            className="mobile-nav-link"
            onClick={() => setMobileMenuOpen(false)}
          >
            <span>Craft &amp; Fabrics</span>
            <span className="mobile-nav-hint">Atelier</span>
          </a>
          <button type="button" className="mobile-nav-link" onClick={handleTrackOrder}>
            <span>Track Existing Order</span>
            <Search size={15} />
          </button>
          {isSeller && (
            <button type="button" className="mobile-nav-link" onClick={handleOpenAdmin}>
              <span>Seller Studio (Upload Shirts)</span>
              <Store size={15} />
            </button>
          )}
        </nav>
      )}
    </header>
  );
}
