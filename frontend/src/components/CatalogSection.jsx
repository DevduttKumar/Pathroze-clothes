import React, { useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import ShirtCard from "./ShirtCard";

export default function CatalogSection({
  shirts,
  filtersMeta,
  activeFilters,
  wishlistIds,
  onToggleWishlist,
  onChangeFilter,
  loading,
  error,
  onInspectShirt,
  onAddToBag,
}) {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const categories = ["All", ...(filtersMeta.categories || [])];
  const fits = ["All", ...(filtersMeta.fits || [])];
  const sizes = ["All", ...(filtersMeta.sizes || [])];

  const activeFilterCount =
    (activeFilters.fit !== "All" ? 1 : 0) +
    (activeFilters.size !== "All" ? 1 : 0) +
    (activeFilters.sort !== "featured" ? 1 : 0);

  return (
    <section id="collection" className="section-pad">
      <div className="container">
        <div className="section-header">
          <div>
            <span className="eyebrow" style={{ color: "var(--accent)" }}>
              The Shirt Collection
            </span>
            <h2 className="section-title">Cut Exclusively for Upper-Body Tailoring</h2>
            <p className="section-desc">
              Filter by weave, silhouette, or live in-stock size directly from our SQL inventory.
            </p>
          </div>
        </div>

        <div className="filter-panel">
          <div className="category-pills" role="tablist" aria-label="Shirt Categories">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={activeFilters.category === cat}
                className={`pill-btn ${activeFilters.category === cat ? "active" : ""}`}
                onClick={() => onChangeFilter("category", cat)}
              >
                {cat === "All" ? "All Shirts" : cat}
              </button>
            ))}
          </div>

          <div className="mobile-filter-bar">
            <div className="search-wrap" style={{ flex: 1 }}>
              <Search size={15} className="search-icon" />
              <input
                type="search"
                className="input-field search-input"
                placeholder="Search fabric, color, shirt..."
                value={activeFilters.search}
                onChange={(e) => onChangeFilter("search", e.target.value)}
                aria-label="Search shirts"
              />
            </div>

            <button
              type="button"
              className={`mobile-filter-toggle ${mobileFiltersOpen || activeFilterCount > 0 ? "active" : ""}`}
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              aria-expanded={mobileFiltersOpen}
            >
              <SlidersHorizontal size={15} />
              <span>Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}</span>
            </button>
          </div>

          <div className={`filter-controls ${mobileFiltersOpen ? "open-mobile" : ""}`}>
            <div className="search-wrap desktop-search-wrap">
              <Search size={15} className="search-icon" />
              <input
                type="search"
                className="input-field search-input"
                placeholder="Search fabric, color, or shirt name..."
                value={activeFilters.search}
                onChange={(e) => onChangeFilter("search", e.target.value)}
                aria-label="Search shirts"
              />
            </div>

            <select
              className="select-field"
              value={activeFilters.fit}
              onChange={(e) => onChangeFilter("fit", e.target.value)}
              aria-label="Filter by fit"
            >
              {fits.map((fit) => (
                <option key={fit} value={fit}>
                  {fit === "All" ? "Fit: All Silhouettes" : `Fit: ${fit}`}
                </option>
              ))}
            </select>

            <select
              className="select-field"
              value={activeFilters.size}
              onChange={(e) => onChangeFilter("size", e.target.value)}
              aria-label="Filter by available size"
            >
              {sizes.map((size) => (
                <option key={size} value={size}>
                  {size === "All" ? "Size: Any Available" : `In Stock: Size ${size}`}
                </option>
              ))}
            </select>

            <select
              className="select-field"
              value={activeFilters.sort}
              onChange={(e) => onChangeFilter("sort", e.target.value)}
              aria-label="Sort shirts"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="newest">Newest Editions</option>
            </select>

            <span className="results-meta">
              {loading ? "Querying SQL..." : `${shirts.length} shirt${shirts.length === 1 ? "" : "s"}`}
            </span>
          </div>
        </div>

        {error && <div className="alert-error">{error}</div>}

        {!loading && !error && shirts.length === 0 ? (
          <div
            style={{
              textAlign: "center",
              padding: "56px 24px",
              background: "var(--bg-elevated)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-md)",
            }}
          >
            <h3 style={{ fontFamily: "var(--font-display)", fontSize: 28, margin: "0 0 8px" }}>
              No shirts match those filters
            </h3>
            <p style={{ color: "var(--ink-muted)", margin: "0 0 18px" }}>
              Try clearing your search or switching to another silhouette.
            </p>
            <button
              type="button"
              className="btn-outline"
              onClick={() => onChangeFilter("RESET", null)}
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="shirt-grid">
            {shirts.map((shirt) => (
              <ShirtCard
                key={shirt.id}
                shirt={shirt}
                isWishlisted={wishlistIds?.includes(shirt.id)}
                onToggleWishlist={onToggleWishlist}
                onInspect={onInspectShirt}
                onAddToBag={onAddToBag}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
