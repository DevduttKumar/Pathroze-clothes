import React, { useCallback, useEffect, useState } from "react";
import {
  fetchFilters,
  fetchSellerMe,
  fetchShirts,
  formatPrice,
  getSellerToken,
  sellerLogout,
  setSellerToken,
} from "./api";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import CatalogSection from "./components/CatalogSection";
import CraftSection from "./components/CraftSection";
import ShirtModal from "./components/ShirtModal";
import CartDrawer from "./components/CartDrawer";
import CheckoutModal from "./components/CheckoutModal";
import OrderLookupModal from "./components/OrderLookupModal";
import SellerLoginModal from "./components/SellerLoginModal";
import AdminDashboard from "./components/AdminDashboard";
import Footer from "./components/Footer";

const INITIAL_FILTERS = {
  category: "All",
  fit: "All",
  size: "All",
  search: "",
  sort: "featured",
};

function isSellerHash(hash) {
  return hash === "#admin" || hash === "#seller";
}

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

  const [seller, setSeller] = useState(null);
  const [sellerAuthChecked, setSellerAuthChecked] = useState(() => !getSellerToken());
  const [sellerLoginOpen, setSellerLoginOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);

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

  const refreshCatalogAndFilters = useCallback(() => {
    fetchFilters()
      .then((meta) => setFiltersMeta(meta))
      .catch(() => {});
    loadShirts(activeFilters);
  }, [activeFilters, loadShirts]);

  useEffect(() => {
    fetchFilters()
      .then((meta) => setFiltersMeta(meta))
      .catch(() => {});
  }, []);

  // Verify existing seller session if a token is stored
  useEffect(() => {
    const token = getSellerToken();
    if (!token) {
      setSellerAuthChecked(true);
      if (isSellerHash(window.location.hash)) {
        setSellerLoginOpen(true);
      }
      return;
    }

    fetchSellerMe()
      .then((profile) => {
        setSeller(profile);
        if (isSellerHash(window.location.hash)) {
          setAdminOpen(true);
        }
      })
      .catch(() => {
        setSellerToken("");
        setSeller(null);
        if (isSellerHash(window.location.hash)) {
          setSellerLoginOpen(true);
        }
      })
      .finally(() => {
        setSellerAuthChecked(true);
      });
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

  const handleOpenShirt = useCallback((shirt) => {
    setInspectedShirt(shirt);
    if (window.location.hash !== `#shirt/${shirt.slug}`) {
      window.history.pushState({ shirtSlug: shirt.slug }, "", `#shirt/${shirt.slug}`);
    }
  }, []);

  const handleCloseShirt = useCallback(() => {
    setInspectedShirt(null);
    if (window.location.hash.startsWith("#shirt/")) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }, []);

  const handleOpenSellerPortal = useCallback(() => {
    if (seller) {
      setAdminOpen(true);
      if (window.location.hash !== "#admin") {
        window.history.pushState({ admin: true }, "", "#admin");
      }
    } else {
      setSellerLoginOpen(true);
    }
  }, [seller]);

  const handleCloseAdmin = useCallback(() => {
    setAdminOpen(false);
    if (isSellerHash(window.location.hash)) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }, []);

  const handleSellerLoginSuccess = useCallback((profile) => {
    setSeller({ seller_id: profile.seller_id, display_name: profile.display_name });
    setSellerLoginOpen(false);
    setAdminOpen(true);
    if (window.location.hash !== "#admin") {
      window.history.pushState({ admin: true }, "", "#admin");
    }
    showToast(`Welcome back, ${profile.display_name}`);
  }, [showToast]);

  const handleSellerLogout = useCallback(async () => {
    await sellerLogout();
    setSeller(null);
    setAdminOpen(false);
    if (isSellerHash(window.location.hash)) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    showToast("Signed out of Seller Studio");
  }, [showToast]);

  const handleSellerAuthExpired = useCallback(() => {
    setSellerToken("");
    setSeller(null);
    setAdminOpen(false);
    setSellerLoginOpen(true);
    showToast("Please sign in again to access Seller Studio");
  }, [showToast]);

  useEffect(() => {
    const onPopState = () => {
      if (!window.location.hash.startsWith("#shirt/")) {
        setInspectedShirt(null);
      }
      if (isSellerHash(window.location.hash)) {
        if (seller) {
          setAdminOpen(true);
        } else if (sellerAuthChecked) {
          setSellerLoginOpen(true);
        }
      } else {
        setAdminOpen(false);
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [seller, sellerAuthChecked]);

  const bagCount = bag.reduce((sum, item) => sum + item.quantity, 0);
  const bagSubtotalCents = bag.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);
  const anyModalOpen = Boolean(
    inspectedShirt || bagOpen || checkoutOpen || lookupOpen || adminOpen || sellerLoginOpen
  );

  return (
    <div className="app-shell">
      <Navbar
        bagCount={bagCount}
        isSeller={Boolean(seller)}
        onOpenBag={() => setBagOpen(true)}
        onOpenOrderLookup={() => setLookupOpen(true)}
        onOpenAdmin={handleOpenSellerPortal}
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
          onInspectShirt={handleOpenShirt}
          onAddToBag={handleAddToBag}
        />

        <CraftSection />
      </main>

      <Footer
        isSeller={Boolean(seller)}
        onOpenOrderLookup={() => setLookupOpen(true)}
        onOpenSellerPortal={handleOpenSellerPortal}
      />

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
        bagCount={bagCount}
        onOpenBag={() => setBagOpen(true)}
        onClose={handleCloseShirt}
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

      <SellerLoginModal
        isOpen={sellerLoginOpen}
        onClose={() => {
          setSellerLoginOpen(false);
          if (isSellerHash(window.location.hash)) {
            window.history.replaceState(null, "", window.location.pathname + window.location.search);
          }
        }}
        onSuccess={handleSellerLoginSuccess}
      />

      <AdminDashboard
        isOpen={adminOpen}
        seller={seller}
        onClose={handleCloseAdmin}
        onCatalogUpdated={refreshCatalogAndFilters}
        onLogout={handleSellerLogout}
        onAuthExpired={handleSellerAuthExpired}
      />

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
