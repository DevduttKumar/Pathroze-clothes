import React, { useCallback, useEffect, useState } from "react";
import { fetchFilters, fetchShirts, formatPrice } from "./api";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import CatalogSection from "./components/CatalogSection";
import CraftSection from "./components/CraftSection";
import ShirtModal from "./components/ShirtModal";
import CartDrawer from "./components/CartDrawer";
import CheckoutModal from "./components/CheckoutModal";
import OrderLookupModal from "./components/OrderLookupModal";
import Footer from "./components/Footer";

const INITIAL_FILTERS = {
  category: "All",
  fit: "All",
  size: "All",
  search: "",
  sort: "featured",
};

export default function App() {
  const [shirts, setShirts] = useState([]);
  const [filtersMeta, setFiltersMeta] = useState({ categories: [], fits: [], sizes: [] });
  const [activeFilters, setActiveFilters] = useState(INITIAL_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [inspectedShirt, setInspectedShirt] = useState(null);
  const [bagOpen, setBagOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [lookupOpen, setLookupOpen] = useState(false);
  const [lastOrderNumber, setLastOrderNumber] = useState("");
  const [toast, setToast] = useState("");

  const [bag, setBag] = useState(() => {
    try {
      const saved = localStorage.getItem("pathroze_bag");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("pathroze_bag", JSON.stringify(bag));
    } catch {
      // Ignore storage failures
    }
  }, [bag]);

  const showToast = useCallback((message) => {
    setToast(message);
    window.clearTimeout(window.__pathrozeToastTimer);
    window.__pathrozeToastTimer = window.setTimeout(() => setToast(""), 3200);
  }, []);

  const loadShirts = useCallback(async (filters) => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchShirts(filters);
      setShirts(data);
    } catch (err) {
      setError(err.message || "Unable to load shirts from backend.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFilters()
      .then((meta) => setFiltersMeta(meta))
      .catch(() => { });
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadShirts(activeFilters);
    }, 150);
    return () => window.clearTimeout(timer);
  }, [activeFilters, loadShirts]);

  const handleChangeFilter = (key, value) => {
    if (key === "RESET") {
      setActiveFilters(INITIAL_FILTERS);
      return;
    }
    setActiveFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleAddToBag = (shirt, size, quantity) => {
    const variant = shirt.variants.find((v) => v.size === size);
    if (!variant || variant.stock_qty <= 0) return;

    setBag((prev) => {
      const existing = prev.find((item) => item.shirtId === shirt.id && item.size === size);
      if (existing) {
        const nextQty = Math.min(variant.stock_qty, existing.quantity + quantity);
        return prev.map((item) =>
          item.shirtId === shirt.id && item.size === size
            ? { ...item, quantity: nextQty, maxStock: variant.stock_qty }
            : item
        );
      }
      return [
        ...prev,
        {
          shirtId: shirt.id,
          slug: shirt.slug,
          name: shirt.name,
          size,
          quantity: Math.min(variant.stock_qty, quantity),
          maxStock: variant.stock_qty,
          priceCents: shirt.price_cents,
          imageUrl: shirt.image_url,
          colorName: shirt.color_name,
        },
      ];
    });
    showToast(`Added ${shirt.name} (${size}) to your bag`);
    setBagOpen(true);
  };

  const handleUpdateQty = (shirtId, size, nextQty) => {
    if (nextQty <= 0) {
      handleRemoveItem(shirtId, size);
      return;
    }
    setBag((prev) =>
      prev.map((item) =>
        item.shirtId === shirtId && item.size === size
          ? { ...item, quantity: Math.min(item.maxStock, nextQty) }
          : item
      )
    );
  };

  const handleRemoveItem = (shirtId, size) => {
    setBag((prev) => prev.filter((item) => !(item.shirtId === shirtId && item.size === size)));
  };

  const handleOrderComplete = (order) => {
    setBag([]);
    setLastOrderNumber(order.order_number);
    loadShirts(activeFilters);
  };

  const bagCount = bag.reduce((sum, item) => sum + item.quantity, 0);
  const bagSubtotalCents = bag.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);
  const anyModalOpen = Boolean(inspectedShirt || bagOpen || checkoutOpen || lookupOpen);

  return (
    <div className="app-shell">
      <Navbar
        bagCount={bagCount}
        onOpenBag={() => setBagOpen(true)}
        onOpenOrderLookup={() => setLookupOpen(true)}
      />

      <main>
        <Hero
          shirtCount={shirts.length || 5}
          onOpenOrderLookup={() => setLookupOpen(true)}
        />

        <CatalogSection
          shirts={shirts}
          filtersMeta={filtersMeta}
          activeFilters={activeFilters}
          onChangeFilter={handleChangeFilter}
          loading={loading}
          error={error}
          onInspectShirt={setInspectedShirt}
          onAddToBag={handleAddToBag}
        />

        <CraftSection />
      </main>

      <Footer onOpenOrderLookup={() => setLookupOpen(true)} />

      {bagCount > 0 && !anyModalOpen && (
        <div className="mobile-sticky-bag">
          <button
            type="button"
            className="mobile-sticky-bag-btn"
            onClick={() => setBagOpen(true)}
          >
            <span>
              View Shirt Bag · <strong>{bagCount}</strong> {bagCount === 1 ? "item" : "items"}
            </span>
            <span>{formatPrice(bagSubtotalCents)} →</span>
          </button>
        </div>
      )}

      <ShirtModal
        shirt={inspectedShirt}
        onClose={() => setInspectedShirt(null)}
        onAddToBag={handleAddToBag}
      />

      <CartDrawer
        isOpen={bagOpen}
        items={bag}
        onClose={() => setBagOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onCheckout={() => {
          setBagOpen(false);
          setCheckoutOpen(true);
        }}
      />

      <CheckoutModal
        isOpen={checkoutOpen}
        items={bag}
        onClose={() => setCheckoutOpen(false)}
        onOrderComplete={handleOrderComplete}
      />

      <OrderLookupModal
        isOpen={lookupOpen}
        onClose={() => setLookupOpen(false)}
        lastOrderNumber={lastOrderNumber}
      />

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
