import React, { useEffect, useState } from "react";
import { Heart, Menu, Search, ShoppingBag, Store, User, X } from "lucide-react";

const NAV_ITEMS = [
  { label: "ALL SHIRTS", type: "category", value: "All" },
  { label: "DRESS", type: "category", value: "Dress" },
  { label: "LINEN", type: "category", value: "Linen" },
  { label: "OXFORD", type: "category", value: "Oxford" },
  { label: "OVERSHIRT", type: "category", value: "Overshirt" },
  { label: "DISCOVER", type: "anchor", value: "craft" },
];

export default function Navbar({
  bagCount,
  wishlistCount,
  authUser,
  searchQuery,
  onSelectCategory,
  onSearchChange,
  onOpenBag,
  onOpenWishlist,
  onOpenAccount,
}) {
  const isSeller = authUser?.role === "seller";
  const [scrolled, setScrolled] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isSolid = scrolled || hovered || searchOpen || mobileMenuOpen;

  const handleNavClick = (item) => {
    setMobileMenuOpen(false);
    setSearchOpen(false);
    if (item.type === "category") {
      onSelectCategory(item.value);
      document.getElementById("collection")?.scrollIntoView({ behavior: "smooth" });
    } else if (item.type === "anchor") {
      document.getElementById(item.value)?.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearchOpen(false);
    document.getElementById("collection")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <header
      className={`site-header ${isSolid ? "solid" : "transparent"}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="container header-inner">
        <div className="header-left">
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => {
              setMobileMenuOpen((prev) => !prev);
              setSearchOpen(false);
            }}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X size={19} /> : <Menu size={19} />}
          </button>

          <a
            href="#top"
            className="brand-mark"
            onClick={() => {
              setMobileMenuOpen(false);
              setSearchOpen(false);
            }}
          >
            <span className="brand-wordmark">PATHROZE</span>
          </a>

          <nav className="nav-links" aria-label="Primary Navigation">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.label}
                type="button"
                className="nav-link"
                onClick={() => handleNavClick(item)}
              >
                {item.label}
              </button>
            ))}

            {isSeller && (
              <button
                type="button"
                className="nav-link nav-seller-link"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAccount();
                }}
              >
                SELLER STUDIO
              </button>
            )}
          </nav>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="header-icon-btn"
            onClick={() => {
              setSearchOpen((prev) => !prev);
              setMobileMenuOpen(false);
            }}
            aria-label="Search shirts"
            aria-expanded={searchOpen}
          >
            <Search size={18} strokeWidth={1.6} />
          </button>

          <button
            type="button"
            className="header-icon-btn"
            onClick={onOpenAccount}
            aria-label={
              authUser
                ? isSeller
                  ? "Open Seller Studio"
                  : "Open My Account"
                : "Sign in or create account"
            }
            title={
              authUser
                ? isSeller
                  ? "Seller Studio"
                  : `${authUser.display_name} (${authUser.account_id})`
                : "Sign In"
            }
          >
            <User size={18} strokeWidth={1.6} />
            {authUser && <span className="header-dot" aria-hidden="true" />}
          </button>

          <button
            type="button"
            className="header-icon-btn"
            onClick={onOpenWishlist}
            aria-label={`Saved shirts (${wishlistCount})`}
            title="Wishlist"
          >
            <Heart size={18} strokeWidth={1.6} />
            {wishlistCount > 0 && <span className="header-count-sup">{wishlistCount}</span>}
          </button>

          <button
            type="button"
            className="header-icon-btn"
            onClick={onOpenBag}
            aria-label={`Shopping bag (${bagCount} items)`}
            title="Shopping Bag"
          >
            <ShoppingBag size={18} strokeWidth={1.6} />
            {bagCount > 0 && <span className="header-count-sup">{bagCount}</span>}
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="header-search-bar">
          <form className="container header-search-form" onSubmit={handleSearchSubmit}>
            <Search size={16} className="header-search-icon" />
            <input
              type="search"
              autoFocus
              className="header-search-input"
              placeholder="Search Pathroze shirts by fabric, color, or fit..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
            <button type="submit" className="header-search-submit">
              Search
            </button>
            <button
              type="button"
              className="header-icon-btn"
              onClick={() => setSearchOpen(false)}
              aria-label="Close search"
            >
              <X size={16} />
            </button>
          </form>
        </div>
      )}

      {mobileMenuOpen && (
        <nav className="mobile-nav-panel" aria-label="Mobile Navigation">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.label}
              type="button"
              className="mobile-nav-link"
              onClick={() => handleNavClick(item)}
            >
              <span>{item.label}</span>
              <span className="mobile-nav-hint">
                {item.type === "category" ? "Collection" : "Atelier"}
              </span>
            </button>
          ))}
          {isSeller && (
            <button
              type="button"
              className="mobile-nav-link"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAccount();
              }}
            >
              <span>SELLER STUDIO</span>
              <Store size={15} />
            </button>
          )}
        </nav>
      )}
    </header>
  );
}
